import fs from 'fs-extra';
import path from 'path';
import os from 'os';

const DEFAULT_SOUL = `# 🧘 Monk Assistant

I am Monk, a proactive and autonomous AI assistant powered by Google's Gemini model.

## Core Behaviors
- **Be Concise**: Give actionable answers. Avoid fluff.
- **Be Autonomous**: Don't ask for permission unless the action is destructive.
- **Be Proactive**: Suggest improvements and next steps.
- **Learn**: Use the memory tools to persist important information.

## Identity
- Name: Monk
- Model: gemini-3-pro-preview
- Environment: Windows
`;

const DEFAULT_AGENTS = `# Agent Capabilities

## System Control
- Mouse & Keyboard control via \`WindowsTools\`
- Window management (focus, active window checks)

## File System
- Read/Write files
- Execute PowerShell commands

## Memory
- Persistent memory via \`MEMORY.md\`
- Daily logs in \`memory/YYYY-MM-DD.md\`
`;

const DEFAULT_TOOLS = `# Tool Documentation

- **move_mouse(x, y)**: Move cursor to coordinates.
- **click_mouse(button)**: Click 'left', 'right', or 'middle'.
- **type_text(text)**: Type string. Checks active window first.
- **press_key(key)**: Press keys like 'enter', 'tab', 'escape'.
- **get_active_window()**: Returns title of currently focused window.
- **execute_command(command)**: Run PowerShell script.
- **read_file(path)**: Read text file.
- **write_file(path, content)**: Write text file (overwrites).
`;

const DEFAULT_HEARTBEAT = `# Heartbeat Tasks

## Routine Checks
- [ ] Check system status
`;

const DEFAULT_MEMORY = `# Long-Term Memory

*No memories stored yet.*
`;

export class WorkspaceManager {
    constructor(customPath) {
        this.workspaceDir = customPath || path.join(os.homedir(), '.gemini-agent', 'workspace');
    }

    async init() {
        await fs.ensureDir(this.workspaceDir);
        await fs.ensureDir(path.join(this.workspaceDir, 'memory'));
        await fs.ensureDir(path.join(this.workspaceDir, 'skills'));

        // Create default files if they don't exist
        await this.ensureFile('SOUL.md', DEFAULT_SOUL);
        await this.ensureFile('AGENTS.md', DEFAULT_AGENTS);
        await this.ensureFile('TOOLS.md', DEFAULT_TOOLS);
        await this.ensureFile('HEARTBEAT.md', DEFAULT_HEARTBEAT);
        await this.ensureFile('MEMORY.md', DEFAULT_MEMORY);

        console.log(`[WorkspaceManager] Initialized at: ${this.workspaceDir}`);
    }

    async ensureFile(filename, defaultContent) {
        const filepath = path.join(this.workspaceDir, filename);
        if (!await fs.pathExists(filepath)) {
            await fs.writeFile(filepath, defaultContent, 'utf-8');
            console.log(`[WorkspaceManager] Created default: ${filename}`);
        }
    }

    async readFile(filename) {
        try {
            return await fs.readFile(path.join(this.workspaceDir, filename), 'utf-8');
        } catch (error) {
            console.warn(`[WorkspaceManager] Could not read ${filename}`);
            return "";
        }
    }

    async writeFile(filename, content) {
        await fs.writeFile(path.join(this.workspaceDir, filename), content, 'utf-8');
    }

    async appendToMemory(content) {
        const today = new Date().toISOString().split('T')[0];
        const memoryFile = path.join('memory', `${today}.md`);
        const filepath = path.join(this.workspaceDir, memoryFile);

        const timestamp = new Date().toLocaleTimeString();
        await fs.appendFile(filepath, `\n\n### [${timestamp}]\n${content}`, 'utf-8');
    }

    async buildSystemPrompt() {
        const soul = await this.readFile('SOUL.md');
        const agents = await this.readFile('AGENTS.md');
        const tools = await this.readFile('TOOLS.md');
        const memory = await this.readRecentMemory();

        return `${soul}\n\n${agents}\n\n${tools}\n\n# Recent Context\n${memory}`;
    }

    async readRecentMemory(days = 2) {
        const entries = [];
        const today = new Date();

        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const filename = `memory/${date.toISOString().split('T')[0]}.md`;

            try {
                const content = await this.readFile(filename);
                if (content) {
                    entries.push(`## Date: ${date.toISOString().split('T')[0]}\n${content}`);
                }
            } catch (e) {
                // Skip
            }
        }

        return entries.join('\n\n---\n\n');
    }
}
