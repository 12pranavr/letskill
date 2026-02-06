import TelegramBot from 'node-telegram-bot-api';
import GeminiClient from '../ai/gemini-client.js';
import { executeToolChain } from '../tools/executor.js';
import { recordExecution } from '../memory/context-manager.js';
import { registerBot, setChatId } from '../utils/notifier.js';
import { VisionActionLoop } from '../agent/vision-agent.js';
import { AdvancedGeminiAgent } from '../agent/advanced-agent.js'; // Import Advanced Agent

let bot = null;
let gemini = null;
let visionAgent = null;
let advancedAgent = null; // Advanced Agent instance
const activeSessions = new Map(); // Track active sessions per chat

function escapeMarkdown(text) {
    if (!text) return "";
    return text.toString()
        .replace(/_/g, '\\_')
        .replace(/\*/g, '\\*')
        .replace(/\[/g, '\\[')
        .replace(/`/g, '\\`');
}

export async function initTelegramGateway(token, geminiApiKey, geminiModel) {
    if (!token) return;

    try {
        console.log('Initializing Monk Telegram Gateway...');
        bot = new TelegramBot(token, { polling: true });
        gemini = new GeminiClient(geminiApiKey, geminiModel);
        visionAgent = new VisionActionLoop(gemini);
        advancedAgent = new AdvancedGeminiAgent(geminiApiKey, geminiModel); // Init Advanced Agent
        registerBot(bot);

        bot.on('message', async (msg) => {
            const chatId = msg.chat.id;
            const text = msg.text;
            if (!text) return;

            setChatId(chatId);

            // Check for stop command
            if (text.toLowerCase() === 'stop' || text.toLowerCase() === '/stop') {
                const session = activeSessions.get(chatId);
                if (session) {
                    session.shouldStop = true;
                    // Also stop the advanced agent if it has a stop flag mechanism (passing session there would be good)
                    await bot.sendMessage(chatId, '⏸️ *Stopped*: Halting execution...', { parse_mode: 'Markdown' });
                    console.log('[Monk] Execution stop requested for chat:', chatId);
                } else {
                    await bot.sendMessage(chatId, '⏸️ No active execution to stop.', { parse_mode: 'Markdown' });
                }
                return;
            }

            // Check if there's already an active session
            if (activeSessions.has(chatId)) {
                await bot.sendMessage(chatId, '⚠️ A task is already running. Send "stop" to halt it first.', { parse_mode: 'Markdown' });
                return;
            }

            console.log('[Monk] Command Received: ' + text);

            // SMART ROUTING: Check for Advanced Control Keywords
            // Triggers Advanced Agent automatically for desktop control tasks
            const controlKeywords = ['volume', 'brightness', 'scroll', 'click', 'type', 'move mouse', 'open app', 'close window', 'press key'];
            const isControlTask = controlKeywords.some(keyword => text.toLowerCase().includes(keyword));

            // CHECK FOR ADVANCED CONTROL MODE TRIGGER (Prefix OR Keywords)
            if (isControlTask || text.toLowerCase().startsWith('control:') || text.toLowerCase().startsWith('mcp:')) {
                const session = { shouldStop: false, mode: 'ADVANCED' };
                activeSessions.set(chatId, session);

                try {
                    const goal = text.replace(/^(control:|mcp:)/i, '').trim();
                    await bot.sendMessage(chatId, '🚀 **Advanced Control Activated**: Executing fast...');
                    await advancedAgent.executeGoal(goal, chatId, bot);
                } catch (err) {
                    await bot.sendMessage(chatId, '❌ Advanced Control Error: ' + err.message);
                } finally {
                    activeSessions.delete(chatId);
                }
                return;
            }

            // CHECK FOR VISION MODE TRIGGER
            if (text.toLowerCase().startsWith('vision:') || text.toLowerCase().startsWith('look:')) {
                const session = { shouldStop: false, mode: 'VISION' };
                activeSessions.set(chatId, session);

                try {
                    const goal = text.replace(/^(vision:|look:)/i, '').trim();
                    await visionAgent.executeGoal(goal, chatId, bot); // Start Vision Loop
                } catch (err) {
                    await bot.sendMessage(chatId, '❌ Vision Error: ' + err.message);
                } finally {
                    activeSessions.delete(chatId);
                }
                return; // Skip standard loop
            }

            // Create new session (Standard Mode)
            const session = { shouldStop: false };
            activeSessions.set(chatId, session);

            let currentTask = text;
            let iterations = 0;
            const maxIterations = 50;

            try {
                while (iterations < maxIterations && !session.shouldStop) {
                    bot.sendChatAction(chatId, 'typing');

                    const aiResponse = await gemini.processCommand(currentTask);

                    if (session.shouldStop) break;

                    if (aiResponse.mode === 'CHAT' || !aiResponse.tools || aiResponse.tools.length === 0) {
                        // If specifically a CHAT response with message, send it and finish
                        if (aiResponse.message && aiResponse.message.trim().length > 0) {
                            await bot.sendMessage(chatId, aiResponse.message);
                            break;
                        }

                        // If empty response (no tools, no message), treats as a glitch/mistake -> RETRY
                        console.log('[Monk] Received empty response (no tools, no message). Prompting for clarification...');

                        // Prevent infinite empty loops
                        if (!session.emptyRetries) session.emptyRetries = 0;
                        session.emptyRetries++;

                        if (session.emptyRetries > 3) {
                            await bot.sendMessage(chatId, '⚠️ *Error:* Agent kept returning empty responses. Stopping.');
                            break;
                        }

                        // Feedback to AI to force a proper response
                        currentTask = 'System Warning: You sent an empty response (no tools, no message). \n' +
                            '1. If the task is NOT done, generate the next TOOL usage.\n' +
                            '2. If the task IS done, respond with mode: CHAT and message: "Mission Accomplished".';
                        continue; // Skip the rest and loop again with the new prompt
                    }

                    // History-based Loop Detection (Detects ABAB loops)
                    const toolCallSignature = JSON.stringify(aiResponse.tools);
                    if (!session.toolHistory) session.toolHistory = [];
                    session.toolHistory.push(toolCallSignature);

                    // Keep history short
                    if (session.toolHistory.length > 10) session.toolHistory.shift();

                    // Count occurrences of this specific tool call in history
                    const occurrences = session.toolHistory.filter(sig => sig === toolCallSignature).length;

                    if (occurrences >= 3) {
                        console.log(`[Monk] Loop detected (tool called ${occurrences} times): ${toolCallSignature}`);
                        await bot.sendMessage(chatId, '⚠️ *Loop Detected:* Stopping repetitive command execution.');
                        break;
                    }

                    // Reset retry counter on successful tool generation
                    session.emptyRetries = 0;

                    // Progress update
                    if (aiResponse.message && aiResponse.message.trim().length > 0) {
                        const stepMsg = '⚙️ *Step ' + (iterations + 1) + ':* ' + escapeMarkdown(aiResponse.message);
                        await bot.sendMessage(chatId, stepMsg, { parse_mode: 'Markdown' });
                    }

                    if (session.shouldStop) break;

                    const results = await executeToolChain(aiResponse.tools, 'telegram-' + chatId);

                    if (session.shouldStop) break;

                    let observation = "Observation from last step:\n";
                    results.forEach(res => {
                        observation += (res.success ? '✅' : '❌') + ' Tool: ' + res.tool + ' | Result: ' + (res.message || res.output || 'Done') + '\n';
                    });

                    // Strict prompt to preventing checking/hallucinating new tasks
                    currentTask = 'Original Request: ' + text + '\n\n' + observation + '\n\nSTATUS CHECK: Has the user\'s specific request been fulfilled? \n- IF YES: Respond with mode: CHAT and message: "Mission Accomplished" (or a brief confirmation). DO NOT check other things.\n- IF NO: Continue with the next necessary step only.';
                    iterations++;

                    if (iterations >= maxIterations) {
                        await bot.sendMessage(chatId, '⚠️ *Limit reached:* Mission paused at 50 steps for safety.');
                    }
                }

                if (session.shouldStop) {
                    await bot.sendMessage(chatId, '⏸️ *Stopped*: Execution halted successfully.', { parse_mode: 'Markdown' });
                }
            } catch (error) {
                console.error('[Monk Error]', error);
                await bot.sendMessage(chatId, '❌ *System Error:* ' + error.message);
            } finally {
                // Clean up session
                activeSessions.delete(chatId);
            }
        });

        console.log('Telegram Gateway Active.');
    } catch (error) {
        console.error('Failed to start Telegram bot:', error);
    }
}
