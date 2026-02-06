import { GoogleGenerativeAI } from '@google/generative-ai';
import { AdvancedComputerUse } from '../tools/computer-use-advanced.js';
import { computerUseTools } from '../ai/tool-definitions.js';

export class AdvancedGeminiAgent {
    constructor(apiKey, modelName = 'gemini-1.5-pro') {
        this.genAI = new GoogleGenerativeAI(apiKey);
        // Use gemini-1.5-pro or 2.0-flash-exp for better tool calling
        this.modelName = modelName;

        this.computerUse = new AdvancedComputerUse();
        this.history = [];
    }

    async init() {
        this.model = this.genAI.getGenerativeModel({
            model: this.modelName,
            tools: [{ functionDeclarations: computerUseTools }]
        });
        this.chat = this.model.startChat();
    }

    /**
     * Main Execution Loop
     */
    async executeGoal(goal, chatId, bot) {
        if (!this.chat) await this.init();

        await bot.sendMessage(chatId, '🧠 **Advanced Agent Activated**: Analysis started.');

        const maxSteps = 30;

        for (let step = 0; step < maxSteps; step++) {
            try {
                // 1. Snapshot
                const screenshot = await this.computerUse.screenshot();
                const screenInfo = await this.computerUse.getScreenInfo();

                // 2. Build Message
                // For function calling chat, we send the User message + Image
                const prompt = {
                    role: 'user',
                    parts: [
                        { text: `STEP ${step + 1}/${maxSteps}\nGOAL: ${goal}\nSCREEN: ${screenInfo.width}x${screenInfo.height}\n\nExecute the next step using available tools. If finished, reply with text "TASK COMPLETE".` },
                        { inlineData: { mimeType: 'image/png', data: screenshot } }
                    ]
                };

                // 3. Generate
                console.log(`[AdvancedAgent] Step ${step + 1}: Sending prompt...`);
                const result = await this.chat.sendMessage(prompt.parts);
                const response = result.response;
                const text = response.text();

                console.log(`[AdvancedAgent] Response: ${text.substring(0, 100)}...`);

                // Check completion
                if (text && (text.toLowerCase().includes('task complete') || text.toLowerCase().includes('mission accomplished'))) {
                    await bot.sendMessage(chatId, `✅ **Mission Accomplished**: ${text}`);
                    return;
                }

                // Report text thought process
                if (text) {
                    await bot.sendMessage(chatId, `🤖 ${text}`);
                }

                // 4. Handle Function Calls
                const functionCalls = response.functionCalls();
                if (functionCalls && functionCalls.length > 0) {
                    for (const call of functionCalls) {
                        const { name, args } = call;
                        console.log(`🔧 Tool Call: ${name}`, args);
                        await bot.sendMessage(chatId, `🔧 **Tool**: ${name}`);

                        // Execute
                        const result = await this.executeFunction(name, args);

                        // Send result back to chat (FunctionResponse)
                        await this.chat.sendMessage([
                            {
                                functionResponse: {
                                    name: name,
                                    response: { result: result }
                                }
                            }
                        ]);
                    }
                } else if (!text) {
                    // No text, no tools? 
                    console.log('[AdvancedAgent] Empty response?');
                }

                // Wait for UI
                await this.computerUse.wait(1);

            } catch (error) {
                console.error('[AdvancedAgent] Error:', error);
                await bot.sendMessage(chatId, `❌ Error: ${error.message}`);
                break;
            }
        }
    }

    async executeFunction(name, args) {
        try {
            // Map snake_case to camelCase method names
            // e.g. mouse_move -> mouseMove
            const method = name.replace(/_([a-z])/g, (g) => g[1].toUpperCase());

            if (typeof this.computerUse[method] === 'function') {
                return await this.computerUse[method](...Object.values(args));
            }

            // Direct match?
            if (typeof this.computerUse[name] === 'function') {
                return await this.computerUse[name](...Object.values(args));
            }

            return { error: `Method ${name} / ${method} not found` };
        } catch (e) {
            return { error: e.message };
        }
    }
}
