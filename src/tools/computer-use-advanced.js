import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import screenshot from 'screenshot-desktop';
import { mouse, keyboard, Button, Key, Point, screen } from '@nut-tree-fork/nut-js';
import loudness from 'loudness';
import brightness from 'brightness';

const execAsync = promisify(exec);

// Configure nut.js
mouse.config.autoDelayMs = 10;
mouse.config.mouseSpeed = 2000;
keyboard.config.autoDelayMs = 10;

import * as emailTools from './email-tools.js';

export class AdvancedComputerUse {
    constructor() {
        this.activeProcesses = new Map();
    }

    // ====== SCREEN & VISION ======
    async screenshot() {
        try {
            const img = await screenshot({ format: 'png' });
            return img.toString('base64');
        } catch (error) {
            throw new Error(`Screenshot failed: ${error.message}`);
        }
    }

    async getScreenInfo() {
        try {
            const width = await screen.width();
            const height = await screen.height();
            return { width, height, scale: 1 };
        } catch (e) {
            return { width: 1920, height: 1080, scale: 1, error: e.message };
        }
    }

    // ====== MOUSE CONTROL ======
    async mouseMove(x, y, smooth = true) {
        try {
            const target = new Point(parseInt(x), parseInt(y));
            if (smooth) {
                await mouse.move(scripts.straightTo(target)); // nut.js movement
            } else {
                await mouse.setPosition(target);
            }
            return { x, y };
        } catch (e) {
            return { error: e.message };
        }
    }

    async click(button = 'left', double = false) {
        try {
            let btn = Button.LEFT;
            if (button === 'right') btn = Button.RIGHT;
            if (button === 'middle') btn = Button.MIDDLE;

            if (double) {
                await mouse.doubleClick(btn);
            } else {
                await mouse.click(btn);
            }
            const pos = await mouse.getPosition();
            return { clicked: true, position: pos };
        } catch (e) {
            return { error: e.message };
        }
    }

    async drag(fromX, fromY, toX, toY) {
        try {
            await mouse.setPosition(new Point(parseInt(fromX), parseInt(fromY)));
            await mouse.drag(new Point(parseInt(toX), parseInt(toY)));
            return { dragged: true };
        } catch (e) {
            return { error: e.message };
        }
    }

    async scroll(direction, amount = 100) {
        try {
            if (direction === 'up') await mouse.scrollUp(amount);
            else await mouse.scrollDown(amount);
            return { scrolled: amount };
        } catch (e) {
            return { error: e.message };
        }
    }

    // ====== KEYBOARD CONTROL ======
    async type(text, delayMs = 10) {
        try {
            keyboard.config.autoDelayMs = delayMs;
            await keyboard.type(text);
            keyboard.config.autoDelayMs = 10; // Reset
            return { typed: text.length };
        } catch (e) {
            return { error: e.message };
        }
    }

    async keyPress(key, modifiers = []) {
        try {
            // Nut.js uses Key object. We need a basic mapping or try to find by name.
            // Simplified mapping for common keys
            const keyMap = {
                'enter': Key.Enter, 'escape': Key.Escape, 'tab': Key.Tab,
                'space': Key.Space, 'backspace': Key.Backspace,
                'up': Key.Up, 'down': Key.Down, 'left': Key.Left, 'right': Key.Right,
                'home': Key.Home, 'end': Key.End, 'pageup': Key.PageUp, 'pagedown': Key.PageDown,
                'control': Key.LeftControl, 'alt': Key.LeftAlt, 'shift': Key.LeftShift, 'command': Key.LeftSuper,
                'win': Key.LeftSuper, 'meta': Key.LeftSuper,
                'f1': Key.F1, 'f2': Key.F2, 'f5': Key.F5, 'f11': Key.F11, 'f12': Key.F12
            };

            const nutKey = keyMap[key.toLowerCase()];
            const nutMods = modifiers.map(m => keyMap[m.toLowerCase()]).filter(k => k !== undefined);

            if (nutKey === undefined) {
                // Try single letter
                if (key.length === 1) {
                    await keyboard.type(key);
                    return { pressed: key };
                }
                return { error: `Unknown key: ${key}` };
            }

            if (nutMods.length > 0) {
                await keyboard.pressKey(...nutMods);
                await keyboard.pressKey(nutKey);
                await keyboard.releaseKey(nutKey);
                await keyboard.releaseKey(...nutMods); // Release in reverse order usually better but nut.js handles array
            } else {
                await keyboard.pressKey(nutKey);
                await keyboard.releaseKey(nutKey);
            }
            return { pressed: key, modifiers };
        } catch (e) {
            return { error: e.message };
        }
    }

    // ====== VOLUME CONTROL ======
    async getVolume() {
        try {
            const vol = await loudness.getVolume();
            const muted = await loudness.getMuted();
            return { volume: vol, muted };
        } catch (error) {
            return { error: error.message };
        }
    }

    async setVolume(level) {
        try {
            await loudness.setVolume(Math.max(0, Math.min(100, level)));
            return { volume: level };
        } catch (error) {
            return { error: error.message };
        }
    }

    async mute() {
        await loudness.setMuted(true);
        return { muted: true };
    }

    async unmute() {
        await loudness.setMuted(false);
        return { muted: false };
    }

    async volumeUp(amount = 10) {
        const current = await loudness.getVolume();
        const newVol = Math.min(100, current + amount);
        await loudness.setVolume(newVol);
        return { volume: newVol };
    }

    async volumeDown(amount = 10) {
        const current = await loudness.getVolume();
        const newVol = Math.max(0, current - amount);
        await loudness.setVolume(newVol);
        return { volume: newVol };
    }

    // ====== BRIGHTNESS CONTROL ======
    async getBrightness() {
        try {
            const b = await brightness.get();
            return { brightness: Math.round(b * 100) };
        } catch (error) {
            return { error: error.message };
        }
    }

    async setBrightness(level) {
        try {
            await brightness.set(level / 100);
            return { brightness: level };
        } catch (error) {
            return { error: error.message };
        }
    }

    // ====== TERMINAL ======
    async executeCommand(command, options = {}) {
        const { timeout = 30000, cwd = process.cwd() } = options;
        try {
            // Using powershell as default for windows consistency
            const { stdout, stderr } = await execAsync(command, {
                shell: 'powershell.exe',
                timeout,
                cwd
            });
            return { success: true, stdout: stdout.trim(), stderr: stderr.trim() };
        } catch (e) {
            return { success: false, error: e.message, stderr: e.stderr };
        }
    }

    async openTerminal(type = 'cmd', command = null) {
        let cmd = 'start cmd.exe';
        if (type === 'powershell') cmd = 'start powershell.exe';
        if (command) cmd += ` /k "${command}"`;

        await execAsync(cmd);
        return { opened: type };
    }

    // ====== UTILS ======
    async wait(seconds) {
        await new Promise(r => setTimeout(r, seconds * 1000));
        return { waited: seconds };
    }

    // ====== EMAIL TOOLS ======
    async sendEmail(to, subject, body, generateBody, bodyPrompt, tone) {
        return await emailTools.sendEmail({ to, subject, body, generateBody, bodyPrompt, tone });
    }

    async checkEmails(maxResults) {
        return await emailTools.checkEmails({ maxResults });
    }

    async replyEmail(messageId, threadId, replyBody, generateReply, replyPrompt) {
        return await emailTools.replyEmail({ messageId, threadId, replyBody, generateReply, replyPrompt });
    }

    async searchEmails(query, maxResults) {
        return await emailTools.searchEmails({ query, maxResults });
    }
}
