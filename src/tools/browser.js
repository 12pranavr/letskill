import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function openBrowser({ url }) {
    try {
        const fullUrl = url.startsWith('http') ? url : `https://${url}`;
        await execAsync(`start ${fullUrl}`, { shell: 'powershell.exe' });

        return {
            success: true,
            message: `Opened ${fullUrl} in browser.`,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to open browser: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function searchWeb({ query }) {
    try {
        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        await execAsync(`start "${searchUrl}"`, { shell: 'powershell.exe' });

        return {
            success: true,
            message: `Searching for "${query}"...`,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to search: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function downloadFile({ url, destination }) {
    try {
        // Use PowerShell's Invoke-WebRequest
        const cmd = `Invoke-WebRequest -Uri "${url}" -OutFile "${destination}"`;
        await execAsync(cmd, { shell: 'powershell.exe' });

        return {
            success: true,
            message: `File downloaded to ${destination}`,
            permissionLevel: 1
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to download: ${error.message}`,
            permissionLevel: 1
        };
    }
}
