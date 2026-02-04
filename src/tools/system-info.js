import os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function getSystemInfo() {
    try {
        const cpus = os.cpus();
        const totalMem = os.totalmem();
        const freeMem = os.freemem();

        const info = {
            platform: os.platform(),
            os: os.type(),
            release: os.release(),
            arch: os.arch(),
            cpus: cpus.length,
            cpuModel: cpus[0].model,
            totalMemory: `${(totalMem / 1024 / 1024 / 1024).toFixed(2)} GB`,
            freeMemory: `${(freeMem / 1024 / 1024 / 1024).toFixed(2)} GB`,
            uptime: `${(os.uptime() / 3600).toFixed(2)} hours`
        };

        const formatted = Object.entries(info)
            .map(([key, value]) => `${key}: ${value}`)
            .join('\n');

        return {
            success: true,
            message: `System Information:\n${formatted}`,
            data: info,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to get system info: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function getClipboard() {
    try {
        const { stdout } = await execAsync(
            'Get-Clipboard',
            { shell: 'powershell.exe' }
        );

        return {
            success: true,
            message: `Clipboard content: ${stdout.trim()}`,
            data: stdout.trim(),
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to read clipboard: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function setClipboard({ text }) {
    try {
        await execAsync(
            `Set-Clipboard -Value "${text.replace(/"/g, '`"')}"`,
            { shell: 'powershell.exe' }
        );

        return {
            success: true,
            message: `Text copied to clipboard.`,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to set clipboard: ${error.message}`,
            permissionLevel: 0
        };
    }
}
