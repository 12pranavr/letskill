import TelegramBot from 'node-telegram-bot-api';
import { registerBot, setChatId } from '../utils/notifier.js';

let bot = null;
let agent = null;
const activeSessions = new Map();

function escapeMarkdown(text) {
    if (!text) return "";
    return text.toString()
        .replace(/_/g, '\\_')
        .replace(/\*/g, '\\*')
        .replace(/\[/g, '\\[')
        .replace(/`/g, '\\`');
}

export async function initTelegramGateway(token, advancedAgent) {
    if (!token) return;

    try {
        console.log('Initializing Monk Telegram Gateway...');
        bot = new TelegramBot(token, { polling: true });
        agent = advancedAgent;

        registerBot(bot);

        bot.on('message', async (msg) => {
            const chatId = msg.chat.id;
            const text = msg.text;
            if (!text) return;

            setChatId(chatId);

            console.log(`[Telegram] User ${chatId}: ${text}`);

            // 1. Handle Commands
            if (text.toLowerCase() === '/start') {
                await bot.sendMessage(chatId, '👋 I am Monk. I am online and ready to help.');
                return;
            }

            if (text.toLowerCase() === '/stop' || text.toLowerCase() === 'stop') {
                if (activeSessions.has(chatId)) {
                    // Logic to interrupt agent would be complex since agent.chat is async
                    // For now, we just acknowledge.
                    // Future: Agent needs an AbortController
                    await bot.sendMessage(chatId, '🛑 Stop requested. (Note: Current step may complete)');
                    activeSessions.delete(chatId);
                }
                return;
            }

            if (activeSessions.has(chatId)) {
                await bot.sendMessage(chatId, '⚠️ I am busy with a previous task. Say "stop" to interrupt.');
                return;
            }

            // 2. Start Session
            activeSessions.set(chatId, true);
            const sessionId = `telegram-${chatId}-${Date.now()}`;

            try {
                // Notify "Thinking..."
                await bot.sendChatAction(chatId, 'typing');

                // 3. Delegate to Autonomous Agent
                // The agent handles tools, recursion, and thinking internally.
                const response = await agent.chat(sessionId, text);

                // 4. Send Final Response
                await bot.sendMessage(chatId, response || '✅ Done.');

            } catch (error) {
                console.error('[Telegram] Error:', error);
                await bot.sendMessage(chatId, `❌ Error: ${error.message}`);
            } finally {
                activeSessions.delete(chatId);
            }
        });

        console.log('Telegram Gateway Active.');
    } catch (error) {
        console.error('Failed to start Telegram bot:', error);
    }
}
