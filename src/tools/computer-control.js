import { keyboard, mouse, Button, Key } from '@nut-tree-fork/nut-js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Configure nut-js for better performance
mouse.config.autoDelayMs = 100;
mouse.config.mouseSpeed = 1000;
keyboard.config.autoDelayMs = 50;

/**
 * Move mouse to specific coordinates
 */
export async function moveMouse({ x, y }) {
    try {
        await mouse.setPosition({ x: parseInt(x), y: parseInt(y) });
        return {
            success: true,
            message: `Mouse moved to (${x}, ${y})`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Click mouse button
 */
export async function clickMouse({ button = 'left' }) {
    try {
        let btn = Button.LEFT;
        if (button === 'right') btn = Button.RIGHT;
        else if (button === 'middle') btn = Button.MIDDLE;

        await mouse.click(btn);
        return {
            success: true,
            message: `${button} mouse button clicked`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Double click mouse button
 */
export async function doubleClick({ button = 'left' }) {
    try {
        let btn = Button.LEFT;
        if (button === 'right') btn = Button.RIGHT;
        else if (button === 'middle') btn = Button.MIDDLE;

        await mouse.doubleClick(btn);
        return {
            success: true,
            message: `${button} mouse button double-clicked`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Drag mouse from start to end position
 */
export async function dragMouse({ startX, startY, endX, endY }) {
    try {
        await mouse.setPosition({ x: parseInt(startX), y: parseInt(startY) });
        await mouse.pressButton(Button.LEFT);
        await mouse.setPosition({ x: parseInt(endX), y: parseInt(endY) });
        await mouse.releaseButton(Button.LEFT);

        return {
            success: true,
            message: `Dragged from (${startX}, ${startY}) to (${endX}, ${endY})`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Scroll mouse
 */
export async function scrollMouse({ direction = 'down', amount = 3 }) {
    try {
        const scrollAmount = direction === 'up' ? parseInt(amount) : -parseInt(amount);
        await mouse.scrollDown(Math.abs(scrollAmount));

        return {
            success: true,
            message: `Scrolled ${direction} by ${amount} units`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Get current mouse position
 */
export async function getMousePosition() {
    try {
        const position = await mouse.getPosition();
        return {
            success: true,
            x: position.x,
            y: position.y,
            message: `Mouse at (${position.x}, ${position.y})`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Type text using keyboard
 */
export async function typeText({ text }) {
    try {
        await keyboard.type(text);
        return {
            success: true,
            message: `Typed: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Press a single key
 */
export async function pressKey({ key }) {
    try {
        const keyMap = {
            // Special keys
            'enter': Key.Enter,
            'return': Key.Enter,
            'space': Key.Space,
            'spacebar': Key.Space,
            'backspace': Key.Backspace,
            'delete': Key.Delete,
            'tab': Key.Tab,
            'escape': Key.Escape,
            'esc': Key.Escape,

            // Arrow keys
            'up': Key.Up,
            'down': Key.Down,
            'left': Key.Left,
            'right': Key.Right,

            // Function keys
            'f1': Key.F1, 'f2': Key.F2, 'f3': Key.F3, 'f4': Key.F4,
            'f5': Key.F5, 'f6': Key.F6, 'f7': Key.F7, 'f8': Key.F8,
            'f9': Key.F9, 'f10': Key.F10, 'f11': Key.F11, 'f12': Key.F12,

            // Modifiers
            'shift': Key.LeftShift,
            'ctrl': Key.LeftControl,
            'control': Key.LeftControl,
            'alt': Key.LeftAlt,
            'win': Key.LeftWin,
            'windows': Key.LeftWin,
            'cmd': Key.LeftWin,
            'command': Key.LeftWin,

            // Other keys
            'home': Key.Home,
            'end': Key.End,
            'pageup': Key.PageUp,
            'pagedown': Key.PageDown,
            'insert': Key.Insert,
            'printscreen': Key.Print,
            'pause': Key.Pause,
            'capslock': Key.CapsLock,
            'numlock': Key.NumLock,
            'scrolllock': Key.ScrollLock,
        };

        const keyLower = key.toLowerCase();
        const keyEnum = keyMap[keyLower];

        if (keyEnum) {
            await keyboard.pressKey(keyEnum);
            await keyboard.releaseKey(keyEnum);
            return {
                success: true,
                message: `Pressed key: ${key}`
            };
        } else if (key.length === 1) {
            // Single character - just type it
            await keyboard.type(key);
            return {
                success: true,
                message: `Typed key: ${key}`
            };
        } else {
            return {
                success: false,
                error: `Unknown key: ${key}. Available special keys: enter, space, backspace, tab, escape, arrow keys, function keys, etc.`
            };
        }
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Press hotkey combination (e.g., Ctrl+C, Alt+Tab)
 */
export async function pressHotkey({ keys }) {
    try {
        // Parse keys like "ctrl+c", "alt+tab", "ctrl+shift+esc"
        const keyParts = keys.toLowerCase().split('+').map(k => k.trim());

        const keyMap = {
            'ctrl': Key.LeftControl,
            'control': Key.LeftControl,
            'shift': Key.LeftShift,
            'alt': Key.LeftAlt,
            'win': Key.LeftWin,
            'windows': Key.LeftWin,
            'cmd': Key.LeftWin,
            'tab': Key.Tab,
            'esc': Key.Escape,
            'escape': Key.Escape,
            'enter': Key.Enter,
            'space': Key.Space,
            'delete': Key.Delete,
            'backspace': Key.Backspace,
            'f1': Key.F1, 'f2': Key.F2, 'f3': Key.F3, 'f4': Key.F4,
            'f5': Key.F5, 'f6': Key.F6, 'f7': Key.F7, 'f8': Key.F8,
        };

        const keysToPress = [];
        for (const keyPart of keyParts) {
            if (keyMap[keyPart]) {
                keysToPress.push(keyMap[keyPart]);
            } else if (keyPart.length === 1) {
                // Single character (like 'c' in ctrl+c)
                keysToPress.push(keyPart.toUpperCase());
            }
        }

        if (keysToPress.length === 0) {
            return {
                success: false,
                error: `Invalid hotkey: ${keys}`
            };
        }

        // Press all keys
        for (const key of keysToPress) {
            if (typeof key === 'string') {
                await keyboard.type(key);
            } else {
                await keyboard.pressKey(key);
            }
        }

        // Release in reverse order
        for (let i = keysToPress.length - 1; i >= 0; i--) {
            if (typeof keysToPress[i] !== 'string') {
                await keyboard.releaseKey(keysToPress[i]);
            }
        }

        return {
            success: true,
            message: `Pressed hotkey: ${keys}`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message
        };
    }
}

/**
 * Get active window title
 */
export async function getActiveWindow() {
    try {
        const psCommand = `
            Add-Type @"
                using System;
                using System.Runtime.InteropServices;
                using System.Text;
                public class Win32 {
                    [DllImport("user32.dll")]
                    public static extern IntPtr GetForegroundWindow();
                    [DllImport("user32.dll")]
                    public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
                }
"@
            $hwnd = [Win32]::GetForegroundWindow()
            $sb = New-Object System.Text.StringBuilder 256
            [Win32]::GetWindowText($hwnd, $sb, 256) | Out-Null
            $sb.ToString()
        `;

        const { stdout } = await execAsync(psCommand, { shell: 'powershell.exe' });
        const title = stdout.trim();

        return {
            success: true,
            title: title || 'Unknown',
            message: `Active window: ${title || 'Unknown'}`
        };
    } catch (error) {
        return {
            success: false,
            error: error.message,
            title: 'Unknown'
        };
    }
}
