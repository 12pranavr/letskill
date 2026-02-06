import { execSync } from "child_process";
import os from "os";

/**
 * Set screen brightness (0-100)
 */
export async function setBrightness({ level }) {
    const platform = os.platform();
    const brightnessLevel = Math.max(0, Math.min(100, parseInt(level)));

    try {
        if (platform === "darwin") {
            // macOS - using brightness command
            execSync(`brightness ${brightnessLevel / 100}`);
            return { success: true, message: `Brightness set to ${brightnessLevel}%` };
        } else if (platform === "linux") {
            // Linux - using xrandr
            const displays = execSync(`xrandr | grep " connected" | cut -f1 -d " "`).toString().split('\n').filter(Boolean);
            if (displays.length > 0) {
                execSync(`xrandr --output ${displays[0]} --brightness ${brightnessLevel / 100}`);
                return { success: true, message: `Brightness set to ${brightnessLevel}%` };
            }
            return { success: false, message: "No display found" };
        } else if (platform === "win32") {
            // Windows - Using WMI
            const psCommand = `
        $brightness = ${brightnessLevel}
        try {
          (Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1, $brightness)
          "Success"
        } catch {
          "Error: $_"
        }
      `;

            const result = execSync(`powershell -Command "${psCommand}"`).toString().trim();

            if (result.includes("Success") || !result.includes("Error")) {
                return { success: true, message: `Brightness set to ${brightnessLevel}%` };
            } else {
                return { success: false, error: result };
            }
        }
        return { success: false, message: "Platform not supported" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Get current brightness level
 */
export async function getBrightness() {
    const platform = os.platform();

    try {
        if (platform === "win32") {
            const psCommand = `
        try {
          $brightness = (Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightness).CurrentBrightness
          if ($brightness) { $brightness } else { 50 }
        } catch { 50 }
      `;

            const result = execSync(`powershell -Command "${psCommand}"`).toString().trim();
            const brightness = parseInt(result) || 50;
            return { success: true, level: brightness, message: `Current brightness: ${brightness}%` };
        }
        return { success: false, message: "Platform not supported for getting brightness" };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Increase brightness by amount
 */
export async function increaseBrightness({ amount = 10 }) {
    try {
        const current = await getBrightness();
        if (current.success) {
            const newLevel = Math.min(100, current.level + parseInt(amount));
            return setBrightness({ level: newLevel });
        }
        return current;
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Decrease brightness by amount
 */
export async function decreaseBrightness({ amount = 10 }) {
    try {
        const current = await getBrightness();
        if (current.success) {
            const newLevel = Math.max(0, current.level - parseInt(amount));
            return setBrightness({ level: newLevel });
        }
        return current;
    } catch (e) {
        return { success: false, error: e.message };
    }
}
