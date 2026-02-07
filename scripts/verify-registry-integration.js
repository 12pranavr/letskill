import { executeTerminalCommand } from '../src/tools/registry.js';
import terminalTool from '../src/tools/terminal.js';

async function verifyRegistry() {
    console.log('🧪 Verifying Registry Integration with New Terminal Tool');
    console.log('======================================================');

    try {
        console.log('\n📝 Test 1: Direct Terminal Tool Usage');
        const toolRes = await terminalTool.executeTerminal('cmd', 'echo Tool Works');
        console.log('Direct Tool Result:', toolRes.stdout.trim());

        console.log('\n📝 Test 2: Registry executeTerminalCommand');
        const regRes = await executeTerminalCommand({ command: 'echo Registry Works', shell: 'cmd' });
        console.log('Registry Result:', regRes.stdout.trim());

        if (regRes.success) {
            console.log('\n✅ Verification Successful: Registry correctly wraps new terminal tool.');
        } else {
            console.error('\n❌ Verification Failed: Registry execution returned failure.');
        }

    } catch (e) {
        console.error('❌ Verification Failed with Error:', e);
    }
}

verifyRegistry();
