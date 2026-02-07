import Skill from '../skill-schema.js';

const terminalSkill = new Skill(
    'terminal',
    'Execute any command in Windows terminal (PowerShell/CMD). Can run scripts, manage processes, file operations, system queries, network commands, and any other terminal operations. Use when user wants to run commands, check system status, manage files, or perform any terminal-based task. NO PERMISSION NEEDED - full access.',
    [
        'Execute PowerShell commands',
        'Execute CMD commands',
        'Run batch scripts',
        'Manage processes (list, kill, start)',
        'File operations (create, delete, move, copy)',
        'Directory navigation and management',
        'System information queries',
        'Network operations (ping, ipconfig, netstat)',
        'Environment variable management',
        'Service management',
        'Task scheduling',
        'Registry operations',
        'Package management (npm, pip, chocolatey)',
        'Git operations',
        'Multi-command execution',
        'Script execution (.ps1, .bat, .cmd)'
    ],
    [
        {
            title: 'List Running Processes',
            userRequest: 'Show me all running processes',
            action: 'Use executeTerminal with PowerShell Get-Process',
            language: 'javascript',
            code: `await tools.executeTerminal('powershell', 'Get-Process | Select-Object Name, CPU, Memory | Sort-Object CPU -Descending | Select-Object -First 10');
// Returns top 10 processes by CPU usage`
        },
        {
            title: 'Check Disk Space',
            userRequest: 'How much disk space do I have?',
            action: 'Use executeTerminal with PowerShell',
            language: 'javascript',
            code: `await tools.executeTerminal('powershell', 'Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{Name="Used(GB)";Expression={[math]::Round($_.Used/1GB,2)}}, @{Name="Free(GB)";Expression={[math]::Round($_.Free/1GB,2)}}');
// Returns disk space info for all drives`
        },
        {
            title: 'Kill Process',
            userRequest: 'Kill the Chrome process',
            action: 'Use executeTerminal with taskkill',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'taskkill /F /IM chrome.exe');
// Force kills all Chrome processes`
        },
        {
            title: 'Network Info',
            userRequest: 'What\'s my IP address?',
            action: 'Use executeTerminal with ipconfig',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'ipconfig | findstr IPv4');
// Returns IPv4 addresses`
        },
        {
            title: 'Create Directory',
            userRequest: 'Create a folder called TestProject on Desktop',
            action: 'Use executeTerminal with mkdir',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'mkdir C:\\Users\\%USERNAME%\\Desktop\\TestProject');
// Creates TestProject folder on Desktop`
        },
        {
            title: 'List Files',
            userRequest: 'Show me files in Downloads',
            action: 'Use executeTerminal with dir',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'dir C:\\Users\\%USERNAME%\\Downloads /B');
// Lists files in Downloads folder`
        },
        {
            title: 'System Info',
            userRequest: 'What are my system specs?',
            action: 'Use executeTerminal with systeminfo',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'systeminfo | findstr /C:"OS Name" /C:"System Type" /C:"Total Physical Memory"');
// Returns OS, architecture, and RAM`
        },
        {
            title: 'Install NPM Package',
            userRequest: 'Install axios package',
            action: 'Use executeTerminal with npm',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'npm install axios');
// Installs axios via npm`
        },
        {
            title: 'Git Status',
            userRequest: 'Check git status of current repo',
            action: 'Use executeTerminal with git',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'git status');
// Shows git repository status`
        },
        {
            title: 'Run Python Script',
            userRequest: 'Run my script.py file',
            action: 'Use executeTerminal with python',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'python script.py');
// Executes Python script`
        },
        {
            title: 'Multiple Commands',
            userRequest: 'Create a file and write text to it',
            action: 'Use executeTerminal with chained commands',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'echo Hello World > test.txt && type test.txt');
// Creates file with text and displays content`
        },
        {
            title: 'Ping Network',
            userRequest: 'Ping google.com',
            action: 'Use executeTerminal with ping',
            language: 'javascript',
            code: `await tools.executeTerminal('cmd', 'ping google.com -n 4');
// Pings google.com 4 times`
        }
    ],
    [
        {
            name: 'executeTerminal',
            description: 'Execute command in terminal (shell: "cmd" or "powershell", command: string). Returns stdout and stderr.'
        },
        {
            name: 'executeScript',
            description: 'Execute script file (.bat, .ps1, .cmd). Provide full path to script.'
        },
        {
            name: 'executeMultiple',
            description: 'Execute multiple commands in sequence. Provide array of commands.'
        }
    ]
);

export default terminalSkill;
