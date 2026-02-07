import { exec, spawn } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

class TerminalTool {
    constructor() {
        this.name = 'Terminal';
        this.description = 'Execute commands in Windows terminal';
    }

    /**
     * Execute a command in terminal
     * @param {string} shell - 'cmd' or 'powershell'
     * @param {string} command - Command to execute
     * @param {object} options - Additional options (cwd, timeout, etc.)
     * @returns {Promise<{stdout: string, stderr: string, success: boolean}>}
     */
    async executeTerminal(shell = 'cmd', command, options = {}) {
        return new Promise((resolve, reject) => {
            const {
                cwd = process.cwd(),
                timeout = 30000, // 30 seconds default
                maxBuffer = 1024 * 1024 * 10 // 10MB
            } = options;

            let shellCommand;
            let shellArgs;

            if (shell.toLowerCase() === 'powershell') {
                shellCommand = 'powershell.exe';
                shellArgs = ['-NoProfile', '-NonInteractive', '-Command', command];
            } else {
                shellCommand = 'cmd.exe';
                shellArgs = ['/c', command];
            }

            console.log(`\n🖥️  Executing ${shell.toUpperCase()}: ${command}`);

            const childProcess = spawn(shellCommand, shellArgs, {
                cwd,
                timeout,
                maxBuffer,
                windowsHide: true,
                shell: false
            });

            let stdout = '';
            let stderr = '';

            childProcess.stdout.on('data', (data) => {
                stdout += data.toString();
            });

            childProcess.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            childProcess.on('close', (code) => {
                const result = {
                    stdout: stdout.trim(),
                    stderr: stderr.trim(),
                    exitCode: code,
                    success: code === 0,
                    command: command,
                    shell: shell
                };

                console.log(`✅ Exit Code: ${code}`);
                if (stdout) console.log(`📤 Output:\n${stdout.substring(0, 500)}${stdout.length > 500 ? '...' : ''}`);
                if (stderr) console.log(`⚠️  Errors:\n${stderr.substring(0, 500)}${stderr.length > 500 ? '...' : ''}`);

                resolve(result);
            });

            childProcess.on('error', (error) => {
                console.error(`❌ Execution Error: ${error.message}`);
                reject({
                    stdout: '',
                    stderr: error.message,
                    exitCode: -1,
                    success: false,
                    command: command,
                    shell: shell,
                    error: error.message
                });
            });

            // Handle timeout
            setTimeout(() => {
                if (!childProcess.killed) {
                    try {
                        process.kill(childProcess.pid); // Attempt generic kill
                    } catch (e) {
                        // Ignore if process is already dead or not found
                    }
                    reject({
                        stdout: stdout.trim(),
                        stderr: 'Command timeout exceeded',
                        exitCode: -1,
                        success: false,
                        command: command,
                        shell: shell,
                        error: 'Timeout'
                    });
                }
            }, timeout);
        });
    }

    /**
     * Execute a script file
     * @param {string} scriptPath - Full path to script (.bat, .ps1, .cmd)
     * @returns {Promise<object>}
     */
    async executeScript(scriptPath, args = []) {
        const extension = scriptPath.split('.').pop().toLowerCase();

        let shell, command;

        if (extension === 'ps1') {
            shell = 'powershell';
            command = `& "${scriptPath}" ${args.join(' ')}`;
        } else if (extension === 'bat' || extension === 'cmd') {
            shell = 'cmd';
            command = `"${scriptPath}" ${args.join(' ')}`;
        } else {
            throw new Error(`Unsupported script type: ${extension}`);
        }

        return this.executeTerminal(shell, command);
    }

    /**
     * Execute multiple commands in sequence
     * @param {Array} commands - Array of {shell, command} objects
     * @returns {Promise<Array>}
     */
    async executeMultiple(commands) {
        const results = [];

        for (const cmd of commands) {
            const { shell = 'cmd', command, continueOnError = false } = cmd;

            try {
                const result = await this.executeTerminal(shell, command);
                results.push(result);

                if (!result.success && !continueOnError) {
                    console.log(`⛔ Stopping execution due to error in: ${command}`);
                    break;
                }
            } catch (error) {
                results.push(error);
                if (!continueOnError) break;
            }
        }

        return results;
    }

    /**
     * Quick command helpers for common operations
     */
    async quickCommands() {
        return {
            // Process Management
            listProcesses: () => this.executeTerminal('powershell', 'Get-Process | Select-Object Name, Id, CPU, WorkingSet | Sort-Object CPU -Descending'),
            killProcess: (name) => this.executeTerminal('cmd', `taskkill /F /IM ${name}`),
            killProcessById: (pid) => this.executeTerminal('cmd', `taskkill /F /PID ${pid}`),

            // File Operations
            listFiles: (path = '.') => this.executeTerminal('cmd', `dir "${path}" /B`),
            createDir: (path) => this.executeTerminal('cmd', `mkdir "${path}"`),
            deleteDir: (path) => this.executeTerminal('cmd', `rmdir /S /Q "${path}"`),
            deleteFile: (path) => this.executeTerminal('cmd', `del /F "${path}"`),
            copyFile: (src, dest) => this.executeTerminal('cmd', `copy "${src}" "${dest}"`),
            moveFile: (src, dest) => this.executeTerminal('cmd', `move "${src}" "${dest}"`),

            // System Info
            systemInfo: () => this.executeTerminal('cmd', 'systeminfo'),
            diskSpace: () => this.executeTerminal('powershell', 'Get-PSDrive -PSProvider FileSystem'),
            ipConfig: () => this.executeTerminal('cmd', 'ipconfig /all'),

            // Network
            ping: (host, count = 4) => this.executeTerminal('cmd', `ping ${host} -n ${count}`),
            netstat: () => this.executeTerminal('cmd', 'netstat -an'),

            // Services
            listServices: () => this.executeTerminal('powershell', 'Get-Service'),
            startService: (name) => this.executeTerminal('powershell', `Start-Service -Name ${name}`),
            stopService: (name) => this.executeTerminal('powershell', `Stop-Service -Name ${name}`),
        };
    }
}

export default new TerminalTool();
