import { exec, spawn } from 'child_process';
import util from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execPromise = util.promisify(exec);

export class TerminalControl {
    constructor() {
        this.activeProcesses = new Map();
        this.blockedPatterns = [
            'rm -rf /',
            'rm -rf /*',
            'mkfs',
            'dd if=/dev/zero',
            ':(){:|:&};:',
            'format c:',
            'del /f /s /q c:\\*',
            'rmdir /s /q c:\\',
            ':(){ :|:& };:',
        ];
    }

    isDangerous(command) {
        const lowerCmd = command.toLowerCase().trim();

        // Check blocked patterns
        if (this.blockedPatterns.some(pattern => lowerCmd.includes(pattern.toLowerCase()))) {
            return true;
        }

        // Additional safety checks
        const dangerousPatterns = [
            /rm\s+-rf\s+\/[^\/\s]*/i,  // rm -rf /anything
            /del\s+\/[fs]\s+\/[sq]/i,   // del /f /s
            /format\s+[a-z]:/i,          // format drive
        ];

        return dangerousPatterns.some(pattern => pattern.test(lowerCmd));
    }

    getDownloadsPath() {
        const platform = process.platform;
        const homeDir = os.homedir();
        return path.join(homeDir, 'Downloads');
    }

    async getRecentDownloads(limit = 10) {
        try {
            const downloadsPath = this.getDownloadsPath();
            const files = await fs.readdir(downloadsPath, { withFileTypes: true });

            const fileStats = await Promise.all(
                files.map(async (file) => {
                    const fullPath = path.join(downloadsPath, file.name);
                    try {
                        const stats = await fs.stat(fullPath);
                        return {
                            name: file.name,
                            path: fullPath,
                            isDirectory: file.isDirectory(),
                            size: stats.size,
                            modified: stats.mtime,
                            created: stats.birthtime,
                        };
                    } catch {
                        return null;
                    }
                })
            );

            return fileStats
                .filter(f => f !== null)
                .sort((a, b) => b.modified.getTime() - a.modified.getTime())
                .slice(0, limit);
        } catch (error) {
            throw new Error(`Failed to get recent downloads: ${error.message}`);
        }
    }

    async copyFile(source, destination) {
        try {
            // If destination is a directory, append the filename
            try {
                const destStats = await fs.stat(destination);
                if (destStats.isDirectory()) {
                    destination = path.join(destination, path.basename(source));
                }
            } catch (e) {
                // If destination doesn't exist, treat it as a file path
            }

            await fs.copyFile(source, destination);
            return { success: true, message: `Successfully copied ${path.basename(source)} to ${destination}` };
        } catch (error) {
            return { success: false, error: `Copy failed: ${error.message}` };
        }
    }

    async moveFile(source, destination) {
        try {
            // Resolve ~/ in paths
            const resolvePath = (p) => p.startsWith('~/') ? path.join(os.homedir(), p.slice(2)) : p;
            const src = resolvePath(source);
            let dest = resolvePath(destination);

            // If destination is a directory, append the filename
            try {
                const destStats = await fs.stat(dest);
                if (destStats.isDirectory()) {
                    dest = path.join(dest, path.basename(src));
                }
            } catch (e) { }

            await fs.rename(src, dest);
            return { success: true, message: `Successfully moved ${path.basename(src)} to ${dest}` };
        } catch (error) {
            return { success: false, error: `Move failed: ${error.message}` };
        }
    }

    async fileExists(filePath) {
        try {
            const resolvedPath = filePath.startsWith('~/') ? path.join(os.homedir(), filePath.slice(2)) : filePath;
            await fs.access(resolvedPath);
            const stats = await fs.stat(resolvedPath);
            const type = stats.isDirectory() ? 'Directory' : 'File';
            return { exists: true, type, path: resolvedPath };
        } catch {
            return { exists: false };
        }
    }

    async executeCommand(command, options = {}) {
        // Safety check
        if (this.isDangerous(command)) {
            return {
                success: false,
                stdout: '',
                stderr: '',
                error: '⚠️ Command blocked for safety reasons. This command could harm your system.'
            };
        }

        const {
            timeout = 60000,
            cwd = process.cwd(),
            shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/bash'
        } = options;

        try {
            const { stdout, stderr } = await execPromise(command, {
                cwd,
                shell,
                timeout,
                maxBuffer: 1024 * 1024 * 10 // 10MB
            });

            return {
                success: true,
                stdout: stdout.trim(),
                stderr: stderr.trim(),
                command
            };
        } catch (error) {
            return {
                success: false,
                error: error.message,
                stdout: error.stdout?.trim() || '',
                stderr: error.stderr?.trim() || '',
                command
            };
        }
    }

    // For long-running processes
    spawnProcess(command, args = [], processId) {
        const child = spawn(command, args, {
            shell: true,
            stdio: ['pipe', 'pipe', 'pipe']
        });

        this.activeProcesses.set(processId, child);

        let output = '';
        child.stdout.on('data', (data) => {
            output += data.toString();
        });

        child.stderr.on('data', (data) => {
            output += data.toString();
        });

        return new Promise((resolve) => {
            child.on('close', (code) => {
                this.activeProcesses.delete(processId);
                resolve({
                    success: code === 0,
                    output,
                    exitCode: code
                });
            });
        });
    }

    killProcess(processId) {
        const process = this.activeProcesses.get(processId);
        if (process) {
            process.kill();
            this.activeProcesses.delete(processId);
            return true;
        }
        return false;
    }

    async openTerminal(type = 'cmd', command = '') {
        const platform = process.platform;
        if (platform !== 'win32') {
            return { success: false, error: 'openTerminal currently only supported on Windows' };
        }

        let cmdStr = '';
        if (type === 'powershell') {
            cmdStr = `start powershell.exe -NoExit ${command ? `-Command "${command}"` : ''}`;
        } else {
            // cmd
            cmdStr = `start cmd.exe ${command ? `/k "${command}"` : ''}`;
        }

        try {
            await execPromise(cmdStr);
            return { success: true, message: `Opened new ${type} window` };
        } catch (e) {
            return { success: false, error: e.message };
        }
    }
}

const terminalControl = new TerminalControl();

// Export the instance for general use
export default terminalControl;

// Export standalone functions that wrap instance methods (for registry.js compatibility)
export const executeTerminalCommand = (params) => {
    const { command, ...options } = params || {};
    return terminalControl.executeCommand(command, options);
};

export const executeCommand = (command, options) => {
    return terminalControl.executeCommand(command, options);
};

export const getRecentDownloads = (limit) => {
    return terminalControl.getRecentDownloads(limit);
};

export const copyFile = (source, destination) => {
    return terminalControl.copyFile(source, destination);
};

export const moveFile = (source, destination) => {
    return terminalControl.moveFile(source, destination);
};

export const getDownloadsPath = () => {
    return terminalControl.getDownloadsPath();
};

export const fileExists = (filePath) => {
    return terminalControl.fileExists(filePath);
};

export const openTerminal = (type, command) => {
    return terminalControl.openTerminal(type, command);
};