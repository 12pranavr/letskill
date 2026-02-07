import { TOOLS } from '../src/tools/registry.js';
import * as terminalControl from '../src/tools/terminal-control.js';

async function debug() {
    console.log('🔍 Debugging Registry Tools');

    // Inspect terminalControl import
    console.log('terminalControl exports keys:', Object.keys(terminalControl));
    console.log('Type of getRecentDownloads in terminalControl:', typeof terminalControl.getRecentDownloads);

    const tool = TOOLS.get_recent_downloads;
    console.log('Tool definition found:', !!tool);

    if (tool) {
        console.log('Executing get_recent_downloads...');
        try {
            const result = await tool.fn({ limit: 2 });
            console.log('Result type:', typeof result);
            console.log('Result snippet:', JSON.stringify(result).substring(0, 100));
        } catch (error) {
            console.error('❌ Execution Error:', error);
            console.error('Error string:', error.toString());
            console.error('Error message:', error.message);
        }
    }
}

debug();
