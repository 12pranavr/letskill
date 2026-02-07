import { GoogleGenerativeAI } from '@google/generative-ai';
import { ComputerUse } from '../tools/computer-use.js'; // Legacy wrapper if needed, but we use WindowsTools via Registry now
import { WindowsTools } from '../tools/WindowsTools.js';
import { ToolRegistry } from '../gateway/ToolRegistry.js';
import { WorkspaceManager } from '../workspace/WorkspaceManager.js';
import { compactSession, estimateTokens } from '../memory/context-manager.js'; // Consolidated context
import { RateLimiter } from '../utils/rate-limiter.js';

export class AdvancedGeminiAgent {
    constructor(config, workspace, toolRegistry) {
        this.config = config; // { apiKey, model, thinkingLevel }
        this.workspace = workspace;
        this.toolRegistry = toolRegistry;
        this.genAI = new GoogleGenerativeAI(config.apiKey);
        this.chatSession = null;
        this.model = null;
        // API limits: Flash is ~15 RPM on free tier.
        this.limiter = new RateLimiter(10); // Conservative 10 RPM to be safe
    }

    async init() {
        console.log('[GeminiAgent] Loading system prompt and tools...');

        // 1. Build System Prompt from Workspace
        const systemPrompt = await this.workspace.buildSystemPrompt();

        // 2. Add Thinking Instructions
        const thinkingInstructions = {
            'off': '',
            'minimal': '\n\nThink briefly before acting.',
            'low': '\n\nPlan your steps concisely.',
            'medium': '\n\nAnalyze the request, consider edge cases, and plan step-by-step.',
            'high': '\n\nPerform deep analysis. Consider risks, alternatives, and validation steps.',
            'xhigh': '\n\nExhaustive analysis: Break down, simulate, verify, and execute.'
        };

        const fullPrompt = systemPrompt + (thinkingInstructions[this.config.thinkingLevel] || '');

        // 3. Prepare Tools
        // Convert internal ToolRegistry format to Gemini format
        const toolsList = this.toolRegistry.listTools();
        const geminiTools = [{
            functionDeclarations: toolsList.map(t => ({
                name: t.name,
                description: t.description,
                parameters: t.parameters
            }))
        }];

        // 4. Initialize Model
        this.model = this.genAI.getGenerativeModel({
            model: this.config.model,
            systemInstruction: fullPrompt,
            tools: geminiTools
        }, { apiVersion: 'v1beta' });

        this.chatSession = this.model.startChat();
        console.log('[GeminiAgent] Initialized.');
    }

    async chat(sessionId, userMessage) {
        if (!this.chatSession) await this.init();

        try {
            // 1. Log to Workspace Memory
            // await this.workspace.appendToMemory(`User: ${userMessage}`);

            // 2. Send Message (Rate Limited)
            console.log(`[GeminiAgent] User: ${userMessage.substring(0, 50)}...`);

            const result = await this.limiter.schedule(() => this.chatSession.sendMessage(userMessage));
            const response = result.response;

            // 3. Handle Function Calls (Recursive Loop)
            const functionCalls = response.functionCalls();
            if (functionCalls && functionCalls.length > 0) {
                return await this.handleFunctionCalls(functionCalls);
            }

            const text = response.text();

            // 4. Log Response
            // await this.workspace.appendToMemory(`Agent: ${text}`);

            return text;

        } catch (error) {
            console.error('[GeminiAgent] Chat Error:', error);
            // Handle error response to user
            if (error.status === 429) {
                return "⚠️ I am receiving too many requests. Please wait a moment.";
            }
            return `Error: ${error.message}`;
        }
    }

    async handleFunctionCalls(functionCalls) {
        const functionResponses = [];

        for (const call of functionCalls) {
            console.log(`[GeminiAgent] 🛠️ Tool Call: ${call.name}`, call.args);

            try {
                // Execute Tool via Registry
                const result = await this.toolRegistry.executeTool(call.name, call.args);

                functionResponses.push({
                    functionResponse: {
                        name: call.name,
                        response: { result: result } // Gemini expects 'result' key usually
                    }
                });
            } catch (e) {
                console.error(`[GeminiAgent] Tool Error (${call.name}):`, e);
                functionResponses.push({
                    functionResponse: {
                        name: call.name,
                        response: { error: e.message }
                    }
                });
            }
        }

        // Send results back to model (Rate Limited)
        if (this.chatSession) {
            const result = await this.limiter.schedule(() => this.chatSession.sendMessage(functionResponses));
            const response = result.response;

            // Recursion: Check for more calls
            const nextCalls = response.functionCalls();
            if (nextCalls && nextCalls.length > 0) {
                return await this.handleFunctionCalls(nextCalls);
            }

            const text = response.text();
            console.log(`[GeminiAgent] 🤖 Response: ${text.substring(0, 50)}...`);
            return text;
        }
        return "";
    }
}
