import { execSync } from "child_process";
import os from "os";

/**
 * Lock the screen
 */
export async function lockScreen() {
    const platform = os.platform();

    try {
        if (platform === "darwin") {
            // macOS
            execSync(`/System/Library/CoreServices/Menu\\ Extras/User.menu/Contents/Resources/CGSession -suspend`);
            return { success: true, message: "Screen locked" };
        } else if (platform === "linux") {
            // Linux - try multiple commands
            try {
                execSync(`gnome-screensaver-command -l`);
            } catch {
                execSync(`xdg-screensaver lock`);
            }
            return { success: true, message: "Screen locked" };
        } else if (platform === "win32") {
            // Windows
            execSync(`rundll32.exe user32.dll,LockWorkStation`);
            return { success: true, message: "Screen locked" };
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Put computer to sleep
 */
export async function sleepComputer() {
    const platform = os.platform();

    try {
        if (platform === "darwin") {
            // macOS
            execSync(`pmset sleepnow`);
            return { success: true, message: "Computer going to sleep" };
        } else if (platform === "linux") {
            // Linux
            execSync(`systemctl suspend`);
            return { success: true, message: "Computer going to sleep" };
        } else if (platform === "win32") {
            // Windows
            execSync(`rundll32.exe powrprof.dll,SetSuspendState 0,1,0`);
            return { success: true, message: "Computer going to sleep" };
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Shutdown computer
 */
export async function shutdownComputer({ delay = 0 }) {
    const platform = os.platform();
    const delaySeconds = parseInt(delay);

    try {
        if (platform === "darwin") {
            // macOS
            if (delaySeconds > 0) {
                execSync(`sudo shutdown -h +${Math.ceil(delaySeconds / 60)}`);
            } else {
                execSync(`sudo shutdown -h now`);
            }
            return { success: true, message: `Computer will shutdown in ${delaySeconds} seconds` };
        } else if (platform === "linux") {
            // Linux
            if (delaySeconds > 0) {
                execSync(`shutdown -h +${Math.ceil(delaySeconds / 60)}`);
            } else {
                execSync(`shutdown -h now`);
            }
            return { success: true, message: `Computer will shutdown in ${delaySeconds} seconds` };
        } else if (platform === "win32") {
            // Windows
            execSync(`shutdown /s /t ${delaySeconds}`);
            return { success: true, message: `Computer will shutdown in ${delaySeconds} seconds` };
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Restart computer
 */
export async function restartComputer({ delay = 0 }) {
    const platform = os.platform();
    const delaySeconds = parseInt(delay);

    try {
        if (platform === "darwin") {
            // macOS
            if (delaySeconds > 0) {
                execSync(`sudo shutdown -r +${Math.ceil(delaySeconds / 60)}`);
            } else {
                execSync(`sudo shutdown -r now`);
            }
            return { success: true, message: `Computer will restart in ${delaySeconds} seconds` };
        } else if (platform === "linux") {
            // Linux
            if (delaySeconds > 0) {
                execSync(`shutdown -r +${Math.ceil(delaySeconds / 60)}`);
            } else {
                execSync(`shutdown -r now`);
            }
            return { success: true, message: `Computer will restart in ${delaySeconds} seconds` };
        } else if (platform === "win32") {
            // Windows
            execSync(`shutdown /r /t ${delaySeconds}`);
            return { success: true, message: `Computer will restart in ${delaySeconds} seconds` };
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Log off current user
 */
export async function logoffUser() {
    const platform = os.platform();

    try {
        if (platform === "darwin") {
            // macOS
            execSync(`osascript -e 'tell application "System Events" to log out'`);
            return { success: true, message: "User logged off" };
        } else if (platform === "linux") {
            // Linux
            execSync(`gnome-session-quit --logout --no-prompt`);
            return { success: true, message: "User logged off" };
        } else if (platform === "win32") {
            // Windows
            execSync(`shutdown /l`);
            return { success: true, message: "User logged off" };
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Cancel pending shutdown/restart
 */
export async function cancelShutdown() {
    const platform = os.platform();

    try {
        if (platform === "darwin" || platform === "linux") {
            execSync(`sudo shutdown -c`);
            return { success: true, message: "Shutdown cancelled" };
        } else if (platform === "win32") {
            execSync(`shutdown /a`);
            return { success: true, message: "Shutdown cancelled" };
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}
