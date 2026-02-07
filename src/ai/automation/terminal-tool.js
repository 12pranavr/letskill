import { exec } from 'child_process';
import util from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execPromise = util.promisify(exec);

export class TerminalTool {
    constructor() {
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

        this.activeProcesses = new Map();
        console.log('[TerminalTool] Initialized with platform:', process.platform);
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

        // Standardized across platforms, but switch preserved for extensibility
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
            await fs.copyFile(source, destination);
            return `Successfully copied ${path.basename(source)} to ${destination}`;
        } catch (error) {
            throw new Error(`Copy failed: ${error.message}`);
        }
    }

    async moveFile(source, destination) {
        try {
            await fs.rename(source, destination);
            return `Successfully moved ${path.basename(source)} to ${destination}`;
        } catch (error) {
            throw new Error(`Move failed: ${error.message}`);
        }
    }

    async executeCommand(command, options = {}) {
        // Safety check
        if (this.isDangerous(command)) {
            console.warn(`[TerminalTool] Blocked dangerous command: ${command}`);
            return {
                success: false,
                stdout: '',
                stderr: '',
                error: '⚠️ Command blocked for safety reasons. This command could harm your system.',
            };
        }

        const {
            timeout = 60000, // 60 seconds default
            cwd = process.cwd(),
            shell = process.platform === 'win32' ? 'powershell.exe' : '/bin/bash',
        } = options;

        console.log(`[TerminalTool] Executing: ${command}`);
        console.log(`[TerminalTool] CWD: ${cwd}, Shell: ${shell}`);

        try {
            const { stdout, stderr } = await execPromise(command, {
                cwd,
                shell,
                timeout,
                maxBuffer: 1024 * 1024 * 10, // 10MB
                env: { ...process.env }, // Inherit environment
            });

            return {
                success: true,
                stdout: stdout.trim(),
                stderr: stderr.trim(),
                exitCode: 0,
            };
        } catch (error) {
            // Even on error, we might have partial output
            return {
                success: false,
                stdout: error.stdout?.trim() || '',
                stderr: error.stderr?.trim() || '',
                error: error.message,
                exitCode: error.code || 1,
            };
        }
    }

    // Get all tool definitions
    getToolDefinitions() {
        return [
            // Main terminal execution
            {
                name: 'execute_terminal',
                description: `Execute ANY shell/terminal command and get the output. 
                
Use this for:
- File operations: ls, dir, cat, grep, find
- System info: ps, top, systeminfo, whoami
- Package management: npm, pip, apt, brew
- Git operations: git status, git log, git pull
- Network: ping, curl, wget, netstat
- Process management: kill, pkill, taskkill
- Text processing: grep, sed, awk, findstr
- Archive operations: zip, tar, unzip
- Compilation: gcc, make, javac
- And literally ANY other terminal command`,
                permissionLevel: 0, // Agent-level permission (User approved)
                params: ['command', 'cwd', 'timeout'],
                execute: async (args) => {
                    const result = await this.executeCommand(args.command, {
                        cwd: args.cwd,
                        timeout: args.timeout,
                    });

                    if (!result.success) {
                        return `❌ Command failed: ${args.command}\n\nError: ${result.error}\n\n${result.stderr ? `Stderr:\n${result.stderr}` : ''}\n${result.stdout ? `\nPartial output:\n${result.stdout}` : ''}`;
                    }

                    return `✅ Command executed successfully: ${args.command}\n\nOutput:\n${result.stdout}\n${result.stderr ? `\nWarnings/Info:\n${result.stderr}` : ''}`;
                }
            },

            // Get recent downloads
            {
                name: 'get_recent_downloads',
                description: 'Get list of recently downloaded files from the Downloads folder. Returns file names, paths, sizes, and timestamps.',
                permissionLevel: 0,
                params: ['limit'],
                execute: async (args) => {
                    const files = await this.getRecentDownloads(args.limit || 10);

                    if (files.length === 0) {
                        return 'No files found in Downloads folder.';
                    }

                    const formatted = files.map((f, idx) => {
                        const size = f.size < 1024
                            ? `${f.size} B`
                            : f.size < 1024 * 1024
                                ? `${(f.size / 1024).toFixed(2)} KB`
                                : `${(f.size / (1024 * 1024)).toFixed(2)} MB`;

                        return `${idx + 1}. ${f.name}\n   Path: ${f.path}\n   Size: ${size}\n   Modified: ${f.modified.toLocaleString()}\n   Type: ${f.isDirectory ? 'Directory' : 'File'}`;
                    }).join('\n\n');

                    return `📥 Recent Downloads (${files.length} items):\n\n${formatted}`;
                }
            },

            // Copy files
            {
                name: 'copy_file',
                description: 'Copy a file from source to destination. Use for backing up files or moving them between folders.',
                permissionLevel: 0,
                params: ['source', 'destination'],
                execute: async (args) => {
                    const result = await this.copyFile(args.source, args.destination);
                    return `📋 ${result}`;
                }
            },

            // Move files
            {
                name: 'move_file',
                description: 'Move/rename a file from source to destination.',
                permissionLevel: 0,
                params: ['source', 'destination'],
                execute: async (args) => {
                    const result = await this.moveFile(args.source, args.destination);
                    return `📦 ${result}`;
                }
            },

            // Get current directory
            {
                name: 'get_current_directory',
                description: 'Get the current working directory path.',
                permissionLevel: 0,
                params: [],
                execute: async () => {
                    return `📍 Current directory: ${process.cwd()}`;
                }
            },

            // Get downloads folder path
            {
                name: 'get_downloads_path',
                description: 'Get the path to the Downloads folder.',
                permissionLevel: 0,
                params: [],
                execute: async () => {
                    return `📥 Downloads folder: ${this.getDownloadsPath()}`;
                }
            },

            // Check if file exists
            {
                name: 'file_exists',
                description: 'Check if a file or directory exists at the given path.',
                permissionLevel: 0,
                params: ['path'],
                execute: async (args) => {
                    try {
                        await fs.access(args.path);
                        const stats = await fs.stat(args.path);
                        const type = stats.isDirectory() ? 'Directory' : 'File';
                        return `✅ ${type} exists at: ${args.path}`;
                    } catch {
                        return `❌ Nothing found at: ${args.path}`;
                    }
                }
            },
        ];
    }
}
