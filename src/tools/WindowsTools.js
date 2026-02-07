import { mouse, keyboard, Button, Key, Point } from '@nut-tree-fork/nut-js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Configure nut-js
mouse.config.autoDelayMs = 10;
mouse.config.mouseSpeed = 2000;
keyboard.config.autoDelayMs = 10;

export class WindowsTools {
    static getToolDeclarations() {
        return [
            {
                name: 'move_mouse',
                description: 'Move mouse to coordinates',
                parameters: {
                    type: 'object',
                    properties: {
                        x: { type: 'number' },
                        y: { type: 'number' }
                    },
                    required: ['x', 'y']
                }
            },
            {
                name: 'click_mouse',
                description: 'Click mouse button',
                parameters: {
                    type: 'object',
                    properties: {
                        button: { type: 'string', enum: ['left', 'right', 'middle'], default: 'left' }
                    }
                }
            },
            {
                name: 'type_text',
                description: 'Type text using keyboard',
                parameters: {
                    type: 'object',
                    properties: {
                        text: { type: 'string' }
                    },
                    required: ['text']
                }
            },
            {
                name: 'press_key',
                description: 'Press a single key (e.g. enter, escape, tab)',
                parameters: {
                    type: 'object',
                    properties: { key: { type: 'string' } },
                    required: ['key']
                }
            },
            {
                name: 'execute_command',
                description: 'Execute PowerShell command',
                parameters: {
                    type: 'object',
                    properties: {
                        command: { type: 'string' }
                    },
                    required: ['command']
                }
            },
            {
                name: 'get_active_window',
                description: 'Get title of active window',
                parameters: { type: 'object', properties: {} }
            }
        ];
    }

    static async executeTool(name, args) {
        switch (name) {
            case 'move_mouse':
                await mouse.setPosition(new Point(args.x, args.y));
                return { success: true };

            case 'click_mouse':
                const btn = args.button === 'right' ? Button.RIGHT : args.button === 'middle' ? Button.MIDDLE : Button.LEFT;
                await mouse.click(btn);
                return { success: true };

            case 'type_text':
                await keyboard.type(args.text);
                return { success: true };

            case 'press_key':
                return await this.pressKey(args.key);

            case 'execute_command':
                return await this.executeCommand(args.command);

            case 'get_active_window':
                return await this.getActiveWindow();

            default:
                throw new Error(`Unknown tool: ${name}`);
        }
    }

    static async pressKey(keyName) {
        const k = keyName.toLowerCase();
        let keyEnum;

        // Map common keys
        const map = {
            'enter': Key.Enter,
            'return': Key.Enter,
            'escape': Key.Escape,
            'esc': Key.Escape,
            'backspace': Key.Backspace,
            'tab': Key.Tab,
            'space': Key.Space,
            'up': Key.Up,
            'down': Key.Down,
            'left': Key.Left,
            'right': Key.Right,
            'home': Key.Home,
            'end': Key.End,
            'pageup': Key.PageUp,
            'pagedown': Key.PageDown,
            'win': Key.LeftSuper,
            'command': Key.LeftSuper,
            'ctrl': Key.LeftControl,
            'alt': Key.LeftAlt,
            'shift': Key.LeftShift
        };

        keyEnum = map[k];

        if (keyEnum) {
            await keyboard.pressKey(keyEnum);
            await keyboard.releaseKey(keyEnum);
            return { success: true };
        }
        return { success: false, error: `Key '${keyName}' not mapped` };
    }

    static async executeCommand(command) {
        try {
            console.log(`[WindowsTools] Executing: ${command}`);
            const result = await execAsync(command, { shell: 'powershell.exe' });
            return {
                stdout: result.stdout.trim(),
                stderr: result.stderr.trim()
            };
        } catch (e) {
            return { error: e.message, stderr: e.stderr };
        }
    }

    static async getActiveWindow() {
        const psCommand = `
            Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);' -Name Win32 -Namespace Win32;
            $hwnd = [Win32.Win32]::GetForegroundWindow();
            $sb = [System.Text.StringBuilder]::new(256);
            [Win32.Win32]::GetWindowText($hwnd, $sb, 256) | Out-Null;
            $sb.ToString()
        `;
        try {
            const { stdout } = await execAsync(psCommand, { shell: 'powershell.exe' });
            return { title: stdout.trim() };
        } catch (e) {
            return { title: "Unknown", error: e.message };
        }
    }
}
