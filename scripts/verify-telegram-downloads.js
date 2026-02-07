import GeminiClient from '../src/ai/gemini-client.js';
import { executeToolChain } from '../src/tools/executor.js';
import dotenv from 'dotenv';
dotenv.config();

// Mock Telegram context
const chatId = 'test-chat-123';
const userMessage = "what are my 5 recent downloads";

async function testTelegramFlow() {
    console.log(`[Test] Simulating Telegram message: "${userMessage}"`);

    const gemini = new GeminiClient(process.env.GEMINI_API_KEY, process.env.GEMINI_MODEL);

    try {
        console.log('[Test] 1. Processing command with Gemini...');
        const aiResponse = await gemini.processCommand(userMessage);

        console.log('[Test] AI Response:', JSON.stringify(aiResponse, null, 2));

        if (!aiResponse.tools || aiResponse.tools.length === 0) {
            console.error('❌ Failed: No tools returned by AI.');
            return;
        }

        const toolName = aiResponse.tools[0].name;
        if (toolName !== 'get_recent_downloads') {
            console.error(`❌ Failed: Wrong tool selected. Expected 'get_recent_downloads', got '${toolName}'`);
            return;
        }

        console.log('[Test] 2. Executing tool chain...');
        const results = await executeToolChain(aiResponse.tools, 'telegram-' + chatId);

        console.log('[Test] Tool Results:', JSON.stringify(results, null, 2));

        if (results[0].success) {
            console.log('✅ Telegram downloads query test PASSED');
        } else {
            console.log('❌ Telegram downloads query test FAILED: ' + JSON.stringify(results));
        }

    } catch (error) {
        console.error('❌ Test failed with error:', error);
        if (error.response) {
            const text = await error.response.text();
            console.error('API Error Response:', text);
        }
    }
}

testTelegramFlow();
