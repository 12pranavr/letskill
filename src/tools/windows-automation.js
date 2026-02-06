import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Execute raw PowerShell commands.
 * Matches user request for "WindowsTools & PowerShell Core" capability.
 * WARNING: This is a high-permission tool.
 */
export async function executePowerShell({ command }) {
    // Validate command prevents basic injection potentially, 
    // but the point of this tool is specific raw access for the agent.
    // We rely on permissionLevel: 2 in registry.js for safety.

    try {
        console.log(`[PowerShell] Executing: ${command}`);

        // Use 'powershell.exe -Command' syntax
        // Enclose command in quotes if needed, but usually passed as string
        const { stdout, stderr } = await execAsync(command, {
            shell: 'powershell.exe',
            maxBuffer: 1024 * 1024 * 5 // 5MB buffer for large outputs
        });

        if (stderr && !stdout) {
            // Sometimes PowerShell writes warnings to stderr but still works
            // If we have no stdout but have stderr, it might be an error.
            // But if we have both, it's likely just verbose logs.
            return {
                success: false,
                message: 'PowerShell Error output:',
                error: stderr.trim()
            };
        }

        return {
            success: true,
            output: stdout.trim(),
            // If there's stderr mixed with stdout, include it as warning
            warning: stderr ? stderr.trim() : undefined
        };

    } catch (error) {
        return {
            success: false,
            error: error.message,
            cmd: command
        };
    }
}
