import tools from './src/tools/index.js';

async function testTerminalSkill() {
    console.log('🧪 Testing Terminal Skill\n');
    console.log('='.repeat(50));

    // Test 1: Simple CMD command
    console.log('\n📝 Test 1: List current directory (CMD)');
    const test1 = await tools.executeTerminal('cmd', 'dir /B');
    console.log('Result:', test1.stdout);

    // Test 2: PowerShell command
    console.log('\n📝 Test 2: Get top 5 processes (PowerShell)');
    const test2 = await tools.executeTerminal('powershell',
        'Get-Process | Select-Object Name, CPU | Sort-Object CPU -Descending | Select-Object -First 5'
    );
    console.log('Result:', test2.stdout);

    // Test 3: System info
    console.log('\n📝 Test 3: System information');
    const test3 = await tools.executeTerminal('cmd',
        'systeminfo | findstr /C:"OS Name" /C:"Total Physical Memory"'
    );
    console.log('Result:', test3.stdout);

    // Test 4: Network info
    console.log('\n📝 Test 4: IP Configuration');
    const test4 = await tools.executeTerminal('cmd', 'ipconfig | findstr IPv4');
    console.log('Result:', test4.stdout);

    // Test 5: Create and delete test file
    console.log('\n📝 Test 5: File operations');
    try {
        await tools.executeTerminal('cmd', 'echo Test Content > test-monk.txt');
        const test5a = await tools.executeTerminal('cmd', 'type test-monk.txt');
        console.log('File content:', test5a.stdout);
        await tools.executeTerminal('cmd', 'del test-monk.txt');
        console.log('File deleted');
    } catch (e) {
        console.error('Test 5 failed:', e);
    }

    // Test 6: Multiple commands
    console.log('\n📝 Test 6: Multiple commands in sequence');
    const test6 = await tools.executeMultiple([
        { shell: 'cmd', command: 'echo Command 1' },
        { shell: 'powershell', command: 'Write-Host "Command 2"' },
        { shell: 'cmd', command: 'echo Command 3' }
    ]);
    test6.forEach((result, i) => {
        console.log(`Command ${i + 1}:`, result.stdout);
    });

    // Test 7: Error handling
    console.log('\n📝 Test 7: Error handling (invalid command)');
    const test7 = await tools.executeTerminal('cmd', 'invalidcommand123');
    console.log('Success:', test7.success);
    console.log('Error:', test7.stderr);

    console.log('\n' + '='.repeat(50));
    console.log('✅ All tests completed!\n');
}

testTerminalSkill().catch(console.error);
