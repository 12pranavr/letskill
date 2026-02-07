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
        name: "get_recent_downloads",
        description: "MANDATORY tool for listing recent downloads. Returns file names, paths, sizes, and timestamps from the Downloads folder.",
        parameters: {
            type: "object",
            properties: {
                limit: { type: "number", description: "Number of recent files to return (default 10)" }
            }
        }
    },
    {
        name: "copy_file",
        description: "Copy a file from source to destination. PREFER this over terminal cp/copy commands.",
        parameters: {
            type: "object",
            properties: {
                source: { type: "string", description: "Full path to source file" },
                destination: { type: "string", description: "Full path to destination folder or file" }
            },
            required: ["source", "destination"]
        }
    },
    {
        name: "move_file",
        description: "Move or rename a file. PREFER this over terminal mv/move commands.",
        parameters: {
            type: "object",
            properties: {
                source: { type: "string", description: "Full path to source file" },
                destination: { type: "string", description: "Full path to destination" }
            },
            required: ["source", "destination"]
        }
    },
    {
        name: "get_downloads_path",
        description: "Get the path to the Downloads folder.",
        parameters: { type: "object", properties: {} }
    },
    {
        name: "get_current_directory",
        description: "Get the current working directory path.",
        parameters: { type: "object", properties: {} }
    },
    {
        name: "file_exists",
        description: "Check if a file or directory exists at the given path.",
        parameters: {
            type: "object",
            properties: {
                path: { type: "string", description: "Path to check" }
            },
            required: ["path"]
        }
    },
    {
        name: "execute_command",
        description: "Execute general terminal/shell commands (npm, git, python, etc.). FORBIDDEN for listing downloads or basic file operations.",
        parameters: {
            type: "object",
            properties: {
                command: { type: "string", description: "The shell command to execute" },
                cwd: { type: "string", description: "Working directory (optional)" },
                timeout: { type: "number", description: "Timeout in ms (optional, default 60000)" }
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
    },
    {
        name: "send_email",
        description: "Send a new email with optional AI generation support",
        parameters: {
            type: "object",
            properties: {
                to: { type: "string", description: "Recipient email address" },
                subject: { type: "string", description: "Email subject" },
                body: { type: "string", description: "Manual email body content" },
                generateBody: { type: "boolean", description: "Whether to use AI to generate the body" },
                bodyPrompt: { type: "string", description: "Prompt for AI to generate body if generateBody is true" },
                tone: { type: "string", enum: ["professional", "friendly", "casual", "formal"], description: "Tone for AI generation" }
            },
            required: ["to", "subject"]
        }
    },
    {
        name: "check_emails",
        description: "Fetch and process unread emails, providing summaries and urgency classification",
        parameters: {
            type: "object",
            properties: {
                maxResults: { type: "number", description: "Maximum number of emails to fetch (default 10)" }
            }
        }
    },
    {
        name: "reply_email",
        description: "Reply to an existing email thread",
        parameters: {
            type: "object",
            properties: {
                messageId: { type: "string", description: "ID of the message to reply to" },
                threadId: { type: "string", description: "ID of the thread" },
                replyBody: { type: "string", description: "Manual reply text" },
                generateReply: { type: "boolean", description: "Whether to use AI to generate the reply" },
                replyPrompt: { type: "string", description: "Context or instructions for AI to generate reply" }
            },
            required: ["messageId", "threadId"]
        }
    },
    {
        name: "search_emails",
        description: "Search for emails using Gmail search syntax",
        parameters: {
            type: "object",
            properties: {
                query: { type: "string", description: "Gmail query (e.g., 'from:boss', 'subject:report')" },
                maxResults: { type: "number", description: "Default 10" }
            },
            required: ["query"]
        }
    }
];
