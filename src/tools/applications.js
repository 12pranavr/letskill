import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Common Windows applications and their executable names
const APP_MAPPINGS = {
    'chrome': 'chrome.exe',
    'google chrome': 'chrome.exe',
    'edge': 'msedge.exe',
    'microsoft edge': 'msedge.exe',
    'firefox': 'firefox.exe',
    'notepad': 'notepad.exe',
    'calculator': 'calc.exe',
    'calc': 'calc.exe',
    'explorer': 'explorer.exe',
    'file explorer': 'explorer.exe',
    'vscode': 'code.exe',
    'visual studio code': 'code.exe',
    'spotify': 'spotify.exe',
    'discord': 'discord.exe',
    'word': 'winword.exe',
    'excel': 'excel.exe',
    'powerpoint': 'powerpnt.exe',
    'outlook': 'outlook.exe'
};

export async function openApplication({ name }) {
    try {
        const appName = name.toLowerCase();
        const executable = APP_MAPPINGS[appName] || name;

        // Try to start the application
        await execAsync(`start ${executable}`, { shell: 'powershell.exe' });

        return {
            success: true,
            message: `${name} launched successfully.`,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to open ${name}: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function closeApplication({ name }) {
    try {
        const appName = name.toLowerCase();
        const executable = APP_MAPPINGS[appName] || name;
        const processName = executable.replace('.exe', '');

        await execAsync(`Stop-Process -Name "${processName}" -ErrorAction SilentlyContinue`,
            { shell: 'powershell.exe' });

        return {
            success: true,
            message: `${name} closed successfully.`,
            permissionLevel: 1
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to close ${name}: ${error.message}`,
            permissionLevel: 1
        };
    }
}

export async function getRunningProcesses() {
    try {
        const { stdout } = await execAsync(
            'Get-Process | Select-Object Name, Id, CPU | ConvertTo-Json -Compress',
            { shell: 'powershell.exe' }
        );

        const processes = JSON.parse(stdout);
        const formatted = Array.isArray(processes)
            ? processes.slice(0, 20).map(p => `${p.Name} (PID: ${p.Id})`)
            : [`${processes.Name} (PID: ${processes.Id})`];

        return {
            success: true,
            message: `Active processes:\n${formatted.join('\n')}`,
            data: processes,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to get processes: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function killProcess({ pid }) {
    try {
        await execAsync(`Stop-Process -Id ${pid} -Force`,
            { shell: 'powershell.exe' });

        return {
            success: true,
            message: `Process ${pid} terminated.`,
            permissionLevel: 2
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to kill process: ${error.message}`,
            permissionLevel: 2
        };
    }
}
