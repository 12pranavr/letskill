import { execSync } from "child_process";
import os from "os";

/**
 * Set system volume (0-100)
 */
export async function setVolume({ level }) {
  const platform = os.platform();
  const volumeLevel = Math.max(0, Math.min(100, parseInt(level)));

  try {
    if (platform === "darwin") {
      // macOS
      execSync(`osascript -e "set volume output volume ${volumeLevel}"`);
      return { success: true, message: `Volume set to ${volumeLevel}%` };
    } else if (platform === "linux") {
      // Linux
      execSync(`amixer set Master ${volumeLevel}%`);
      return { success: true, message: `Volume set to ${volumeLevel}%` };
    } else if (platform === "win32") {
      // Windows - Better method using AudioDeviceCmdlets logic or fallback to wscript
      // Using wscript loop is slow but native. 
      // A better way is using a small C# snippet via Add-Type in PowerShell.
      // But for simplicity/reliability without dependencies, let's stick to wscript but optimize it.
      // Actually, we can use the same IAudioEndpointVolume interface used in getVolume to SET volume!

      const psCommand = `
        Add-Type -TypeDefinition @"
          using System.Runtime.InteropServices;
          [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
          interface IAudioEndpointVolume {
            int f(); int g(); int h(); int i();
            int SetMasterVolumeLevelScalar(float fLevel, System.Guid pguidEventContext);
            int GetMasterVolumeLevelScalar(out float pfLevel);
          }
        "@
        $devEnumerator = [System.Activator]::CreateInstance([Type]::GetTypeFromCLSID([Guid]"BCDE0395-E52F-467C-8E3D-C4579291692E"))
        $defaultDevice = [System.Runtime.InteropServices.Marshal]::BindToMoniker("Device_FriendlyName_Audio_Render_")
        $eps = $devEnumerator.GetDefaultAudioEndpoint(0, 0)
        $epv = $eps.Activate([Guid]"5CDF2C82-841E-4546-9722-0CF74078229A", 0, [IntPtr]::Zero)
        $epv.SetMasterVolumeLevelScalar(${volumeLevel / 100}, [System.Guid]::Empty)
      `;
      execSync(`powershell -Command "${psCommand}"`, { stdio: 'ignore' });
      return { success: true, message: `Volume set to ${volumeLevel}%` };
    }
    return { success: false, message: "Platform not supported" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Get current volume level
 */
export async function getVolume() {
  const platform = os.platform();

  try {
    if (platform === "win32") {
      const psCommand = `
        Add-Type -TypeDefinition @"
          using System.Runtime.InteropServices;
          [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
          interface IAudioEndpointVolume {
            int f(); int g(); int h(); int i();
            int GetMasterVolumeLevelScalar(out float pfLevel);
          }
        "@
        $devEnumerator = [System.Activator]::CreateInstance([Type]::GetTypeFromCLSID([Guid]"BCDE0395-E52F-467C-8E3D-C4579291692E"))
        $defaultDevice = [System.Runtime.InteropServices.Marshal]::BindToMoniker("Device_FriendlyName_Audio_Render_")
        [int]$volume = 0
        try { 
          $eps = $devEnumerator.GetDefaultAudioEndpoint(0, 0)
          $epv = $eps.Activate([Guid]"5CDF2C82-841E-4546-9722-0CF74078229A", 0, [IntPtr]::Zero)
          [float]$vol = 0
          $epv.GetMasterVolumeLevelScalar([ref]$vol)
          [int]($vol * 100)
        } catch { 50 }
      `;

      const result = execSync(`powershell -Command "${psCommand}"`).toString().trim();
      const volume = parseInt(result) || 50;
      return { success: true, level: volume, message: `Current volume: ${volume}%` };
    }
    return { success: false, message: "Platform not supported for getting volume" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Mute system volume
 */
export async function muteVolume() {
  const platform = os.platform();

  try {
    if (platform === "darwin") {
      execSync(`osascript -e "set volume output muted true"`);
      return { success: true, message: "Volume muted" };
    } else if (platform === "linux") {
      execSync(`amixer set Master mute`);
      return { success: true, message: "Volume muted" };
    } else if (platform === "win32") {
      // Windows - Press mute key
      const psCommand = `$obj = new-object -com wscript.shell; $obj.SendKeys([char]173)`;
      execSync(`powershell -Command "${psCommand}"`);
      return { success: true, message: "Volume muted" };
    }
    return { success: false, message: "Platform not supported" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Unmute system volume
 */
export async function unmuteVolume() {
  const platform = os.platform();

  try {
    if (platform === "darwin") {
      execSync(`osascript -e "set volume output muted false"`);
      return { success: true, message: "Volume unmuted" };
    } else if (platform === "linux") {
      execSync(`amixer set Master unmute`);
      return { success: true, message: "Volume unmuted" };
    } else if (platform === "win32") {
      // Windows - Press mute key again to unmute
      const psCommand = `$obj = new-object -com wscript.shell; $obj.SendKeys([char]173)`;
      execSync(`powershell -Command "${psCommand}"`);
      return { success: true, message: "Volume toggled" };
    }
    return { success: false, message: "Platform not supported" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Increase volume
 */
export async function increaseVolume({ amount = 5 }) {
  const platform = os.platform();
  try {
    if (platform === "win32") {
      // Press volume up key N times
      const steps = Math.ceil(parseInt(amount) / 2); // Each keypress is usually 2%
      const psCommand = `$obj = new-object -com wscript.shell; 1..${steps} | % { $obj.SendKeys([char]175) }`;
      execSync(`powershell -Command "${psCommand}"`);
      return { success: true, message: `Volume increased (approx ${amount}%)` };
    }
    return { success: false, message: "Platform not fully supported for relative volume yet" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Decrease volume
 */
export async function decreaseVolume({ amount = 5 }) {
  const platform = os.platform();
  try {
    if (platform === "win32") {
      // Press volume down key N times
      const steps = Math.ceil(parseInt(amount) / 2);
      const psCommand = `$obj = new-object -com wscript.shell; 1..${steps} | % { $obj.SendKeys([char]174) }`;
      execSync(`powershell -Command "${psCommand}"`);
      return { success: true, message: `Volume decreased (approx ${amount}%)` };
    }
    return { success: false, message: "Platform not fully supported for relative volume yet" };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Wait for a specified duration
 */
export async function wait({ duration }) {
  const ms = parseInt(duration) * 1000;
  await new Promise(resolve => setTimeout(resolve, ms));
  return { success: true, message: `Waited for ${duration} seconds` };
}

// Legacy function for compatibility
export const main = async ({ action, value }) => {
  if (action === "set") {
    return setVolume({ level: value });
  } else if (action === "get") {
    return getVolume();
  } else if (action === "mute") {
    return muteVolume();
  } else if (action === "unmute") {
    return unmuteVolume();
  } else if (action === "increase") {
    return increaseVolume({ amount: value || 5 });
  } else if (action === "decrease") {
    return decreaseVolume({ amount: value || 5 });
  }
  return { success: false, message: "Invalid action. Use: set, get, mute, unmute, increase, decrease" };
};
