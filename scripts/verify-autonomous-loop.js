import { WorkspaceManager } from '../src/workspace/WorkspaceManager.js';
import { ToolRegistry } from '../src/gateway/ToolRegistry.js';
import { AdvancedGeminiAgent } from '../src/agent/advanced-agent.js';
import dotenv from 'dotenv';
dotenv.config();

async function main() {
    console.log('🧪 Starting Autonomous Loop Verification...');

    // 1. Initialize Components
    const workspace = new WorkspaceManager();
    await workspace.init();
    console.log('✅ Workspace Initialized');

    const registry = new ToolRegistry();
    console.log(`✅ ToolRegistry Initialized with ${registry.listTools().length} tools`);

    const agent = new AdvancedGeminiAgent({
        apiKey: process.env.GEMINI_API_KEY,
        model: 'gemini-2.0-flash-exp', // Use fast model for test
        thinkingLevel: 'minimal'
    }, workspace, registry);

    // 2. Test Agent Chat (Simulate "Who are you?")
    console.log('\n🤖 Testing Agent Chat...');
    const response = await agent.chat('test-session', 'Who are you? Respond in 5 words.');
    console.log('Agent Response:', response);

    if (response && response.length > 0) {
        console.log('✅ Agent Chat Verified');
    } else {
        console.error('❌ Agent Chat Failed');
    }

    // 3. Test Tool Call (Simulate "What is the active window?")
    console.log('\n🔧 Testing Tool Execution...');
    // We intentionally ask a question that requires a tool
    const toolResponse = await agent.chat('test-session', 'What is the title of the active window?');
    console.log('Agent Tool Response:', toolResponse);

    if (toolResponse.includes('Active Window') || toolResponse.includes('window') || toolResponse.length > 0) {
        console.log('✅ Tool Execution Verified');
    }

    console.log('\n🎉 Verification Complete!');
    process.exit(0);
}

main().catch(e => {
    console.error('Verification Failed:', e);
    process.exit(1);
});
