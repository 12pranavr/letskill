export const computerUseTools = [
    {
        name: "screenshot",
        description: "Take a screenshot of the current screen to see what's displayed",
        parameters: { type: "object", properties: {}, required: [] }
    },
    {
        name: "mouse_move",
        description: "Move the mouse cursor to specific coordinates",
        parameters: {
            type: "object",
            properties: {
                x: { type: "number", description: "X coordinate" },
                y: { type: "number", description: "Y coordinate" },
                smooth: { type: "boolean", description: "Use smooth movement" }
            },
            required: ["x", "y"]
        }
    },
    {
        name: "click",
        description: "Click the mouse at current position",
        parameters: {
            type: "object",
            properties: {
                button: { type: "string", enum: ["left", "right", "middle"] },
                double: { type: "boolean" }
            }
        }
    },
    {
        name: "type",
        description: "Type text using the keyboard",
        parameters: {
            type: "object",
            properties: {
                text: { type: "string", description: "Text to type" },
                delayMs: { type: "number", description: "Delay between keystrokes" }
            },
            required: ["text"]
        }
    },
    {
        name: "key_press",
        description: "Press a keyboard key with optional modifiers",
        parameters: {
            type: "object",
            properties: {
                key: { type: "string", description: "Key to press (enter, escape, tab, etc.)" },
                modifiers: { type: "array", items: { type: "string" }, description: "Modifier keys (control, alt, shift)" }
            },
            required: ["key"]
        }
    },
    {
        name: "set_volume",
        description: "Set system volume to a specific level",
        parameters: {
            type: "object",
            properties: {
                level: { type: "number", description: "Volume level 0-100" }
            },
            required: ["level"]
        }
    },
    {
        name: "volume_up",
        description: "Increase system volume",
        parameters: {
            type: "object",
            properties: {
                amount: { type: "number", description: "Amount (default 10)" }
            }
        }
    },
    {
        name: "volume_down",
        description: "Decrease system volume",
        parameters: {
            type: "object",
            properties: {
                amount: { type: "number", description: "Amount (default 10)" }
            }
        }
    },
    {
        name: "mute",
        description: "Mute system audio"
    },
    {
        name: "unmute",
        description: "Unmute system audio"
    },
    {
        name: "set_brightness",
        description: "Set screen brightness",
        parameters: {
            type: "object",
            properties: {
                level: { type: "number", description: "Level 0-100" }
            },
            required: ["level"]
        }
    },
    {
        name: "execute_command",
        description: "Execute a terminal command (PowerShell default)",
        parameters: {
            type: "object",
            properties: {
                command: { type: "string", description: "Command to execute" }
            },
            required: ["command"]
        }
    },
    {
        name: "open_terminal",
        description: "Open a new terminal window",
        parameters: {
            type: "object",
            properties: {
                type: { type: "string", enum: ["cmd", "powershell"] },
                command: { type: "string" }
            }
        }
    },
    {
        name: "wait",
        description: "Wait for a specified number of seconds",
        parameters: {
            type: "object",
            properties: {
                seconds: { type: "number" }
            },
            required: ["seconds"]
        }
    },
    {
        name: "scroll",
        description: "Scroll screen",
        parameters: {
            type: "object",
            properties: {
                direction: { type: "string", enum: ["up", "down"] },
                amount: { type: "number" }
            },
            required: ["direction"]
        }
    }
];
