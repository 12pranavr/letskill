import { TerminalControl } from '../src/tools/terminal-control.js';
import path from 'path';
import fs from 'fs/promises';
import os from 'os';

async function testTerminal() {
    console.log('🔍 Starting Terminal Skills Verification...');
    const tc = new TerminalControl();

    // 1. Test Dangerous Command Detection
    console.log('\n--- 1. Safety Check ---');
    const dangerousCmd = 'rm -rf / --no-preserve-root';
    const safetyResult = await tc.executeCommand(dangerousCmd);
    console.log('Dangerous Command Result:', safetyResult.error || 'FAIL (Command not blocked)');
    if (safetyResult.error && safetyResult.error.includes('blocked')) {
        console.log('✅ Safety check PASSED');
    } else {
        console.log('❌ Safety check FAILED');
    }

    // 2. Test Downloads Path
    console.log('\n--- 2. Downloads Path ---');
    const downloadsPath = tc.getDownloadsPath();
    console.log('Downloads Path:', downloadsPath);
    if (downloadsPath.includes('Downloads')) {
        console.log('✅ Downloads path detection PASSED');
    } else {
        console.log('❌ Downloads path detection FAILED');
    }

    // 3. Test File Operations
    console.log('\n--- 3. File Operations ---');
    const testFile = path.join(os.homedir(), 'terminal_test.txt');
    const copyFile = path.join(os.homedir(), 'terminal_test_copy.txt');

    try {
        await fs.writeFile(testFile, 'Monk terminal test');
        console.log('Test file created.');

        const copyResult = await tc.copyFile(testFile, copyFile);
        console.log('Copy Result:', copyResult.message);

        const existsResult = await tc.fileExists(copyFile);
        console.log('File Exists Result:', existsResult.exists);

        if (existsResult.exists) {
            console.log('✅ File operations PASSED');
        } else {
            console.log('❌ File operations FAILED');
        }

        // Cleanup
        await fs.unlink(testFile);
        await fs.unlink(copyFile);
        console.log('Cleanup completed.');

    } catch (error) {
        console.error('❌ File operations error:', error.message);
    }

    console.log('\n✨ Verification Completed!');
}

testTerminal().catch(console.error);
