import { exec } from 'child_process';

export function execute(args) {
    const level = args.level || 0;
    return new Promise((resolve, reject) => {
        const targetLevel = Math.max(0, Math.min(100, parseInt(level)));
        const command = `powershell -Command "(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1, ${targetLevel})"`;

        exec(command, (error, stdout, stderr) => {
            if (error) return resolve({ success: false, error: error.message });

            exec(`powershell -Command "Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness | Select-Object -ExpandProperty CurrentBrightness"`, (vError, vStdout) => {
                const current = vStdout ? vStdout.trim() : "Unknown";
                resolve({ success: true, message: `Brightness target: ${targetLevel}%. System reports: ${current}%.` });
            });
        });
    });
}
