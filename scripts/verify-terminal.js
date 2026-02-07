import { openTerminal } from '../src/tools/registry.js';

async function testTerminal() {
    console.log('Testing open_terminal Tool...');

    try {
        console.log('1. Opening CMD window...');
        const res1 = await openTerminal({ type: 'cmd', command: 'echo Hello CMD & timeout 5' });
        console.log('CMD Result:', res1);

        console.log('2. Opening PowerShell window...');
        const res2 = await openTerminal({ type: 'powershell', command: 'Write-Host "Hello PowerShell"; Start-Sleep -Seconds 5' });
        console.log('PowerShell Result:', res2);

        if (res1.success && res2.success) {
            console.log('✅ Terminal test PASSED');
        } else {
            console.log('❌ Terminal test FAILED');
        }

    } catch (error) {
        console.error('❌ Test failed with error:', error);
    }
}

testTerminal();
