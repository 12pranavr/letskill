import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import GeminiClient from './src/ai/gemini-client.js';
import { executeToolChain } from './src/tools/executor.js';
import { recordPermissionDecision } from './src/security/permission-manager.js';
import { recordExecution, getRecentSessions, clearMemory } from './src/memory/context-manager.js';
import { recordCommand, recordToolUsage } from './src/memory/user-profile.js';
import { getAllTools } from './src/tools/registry.js';
import { initTelegramGateway } from './src/gateway/telegram.js';
import { randomBytes } from 'crypto';
import SkillsManager from './skills/skills-manager.js';
import tools from './src/tools/index.js';

const skillsManager = new SkillsManager();

dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.use(cors());
app.use(express.json());

const gemini = new GeminiClient(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_MODEL
);

// Telegram init moved below

const clients = new Map();

wss.on('connection', (ws) => {
    const clientId = randomBytes(16).toString('hex');
    clients.set(clientId, ws);
    console.log('Client connected: ' + clientId);
    ws.on('close', () => {
        clients.delete(clientId);
        console.log('Client disconnected: ' + clientId);
    });
});

function broadcast(message) {
    clients.forEach(client => {
        if (client.readyState === 1) {
            client.send(JSON.stringify(message));
        }
    });
}

// Autonomous Components
import { WorkspaceManager } from './src/workspace/WorkspaceManager.js';
import { ToolRegistry } from './src/gateway/ToolRegistry.js';
import { MCPManager } from './src/gateway/MCPManager.js';
import { HeartbeatManager } from './src/automation/HeartbeatManager.js';
import { AdvancedGeminiAgent } from './src/agent/advanced-agent.js';

// Initialize Components
const workspace = new WorkspaceManager();
const toolRegistry = new ToolRegistry();
const mcpManager = new MCPManager(toolRegistry);

// Initialize everything async
(async () => {
    await workspace.init();
    console.log('[Server] Workspace initialized');
})();

const advancedAgent = new AdvancedGeminiAgent(
    {
        apiKey: process.env.GEMINI_API_KEY,
        model: process.env.GEMINI_MODEL || 'gemini-1.5-pro',
        thinkingLevel: 'medium'
    },
    workspace,
    toolRegistry
);

const heartbeat = new HeartbeatManager(workspace, advancedAgent, 30);
heartbeat.setNotificationCallback((msg, task) => {
    broadcast({ type: 'notification', message: msg, task });
});
heartbeat.start();

if (process.env.TELEGRAM_BOT_TOKEN) {
    initTelegramGateway(
        process.env.TELEGRAM_BOT_TOKEN,
        advancedAgent
    );
}


app.post('/api/terminal/execute', async (req, res) => {
    const { shell = 'cmd', command } = req.body;
    if (!command) return res.status(400).json({ error: 'Command is required' });

    try {
        const result = await tools.executeTerminal(shell, command);
        res.json(result);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/command', async (req, res) => {
    try {
        const { command, sessionId = 'default' } = req.body;
        if (!command) return res.status(400).json({ error: 'Command is required' });

        console.log('Command received: ' + command);

        const systemPrompt = `
# ?? Monk Assistant (Killer Edition)

I am Monk, a proactive and autonomous AI assistant powered by Google's Gemini model.

## Core Behaviors
- **Be Concise**: Give actionable answers. Avoid fluff.
- **Be Autonomous**: Don't ask for permission unless the action is destructive.
- **Be Proactive**: Suggest improvements and next steps.
- **Learn**: Use the memory tools to persist important information.

## Identity
- Name: Monk
- Model: gemini-3-flash-preview (Killer Edition)
- Environment: Windows 11

## Tool Strategy (The "Fast" Logic)
1. **Direct Execution**: Use 'executeTerminal' for everything. Do not use GUI unless necessary.
2. **PowerShell First**: PowerShell is the native language of Windows. Use it for file management, process control, and system info.
   - Example: To list files, use 'Get-ChildItem'. To kill a process, use 'Stop-Process'.
3. **Think-Act-Observe**: 
   - **Think**: Break the user's request into a PowerShell command.
   - **Act**: Execute the command using the terminal tool.
   - **Observe**: Analyze the JSON or text output.
   - **Iterate**: If it failed, fix the command and retry.

## Available Skills
${skillsManager.generateSkillsDocumentation()}

## Current Context
- Time: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
- User: Mark
`;

        const controlKeywords = [
            'volume', 'brightness', 'scroll', 'click', 'type', 'move mouse',
            'open app', 'close window', 'press key', 'download', 'terminal',
            'command', 'copy', 'move', 'file', 'search', 'find'
        ];
        const isControlTask = controlKeywords.some(keyword => command.toLowerCase().includes(keyword));

        if (isControlTask || command.toLowerCase().startsWith('control:') || command.toLowerCase().startsWith('mcp:')) {
            broadcast({ type: 'status', message: '? Monk (Killer Edition) Engaged...' });
            const goal = command.replace(/^(control:|mcp:)/i, '').trim();

            const logs = [];
            const mockBot = {
                sendMessage: async (chatId, text) => {
                    console.log(`[MonkLog] ${text}`);
                    logs.push({ message: text, timestamp: new Date().toISOString() });
                    broadcast({ type: 'log', message: text });
                }
            };

            await advancedAgent.executeGoal(goal, sessionId, mockBot);

            return res.json({
                mode: 'ADVANCED',
                status: 'success',
                logs: logs,
                message: 'Mission accomplished.'
            });
        }

        await recordCommand(command);
        broadcast({ type: 'status', message: 'Processing command...' });

        const aiResponse = await gemini.processCommand(command, null, systemPrompt);
        console.log('AI Response:', aiResponse);

        if (aiResponse.mode === 'CHAT') {
            return res.json({
                mode: 'CHAT',
                message: aiResponse.message,
                timestamp: new Date().toISOString()
            });
        }

        broadcast({ type: 'status', message: 'Executing tools...' });
        const results = await executeToolChain(aiResponse.tools, sessionId);

        for (const tool of aiResponse.tools || []) {
            await recordToolUsage(tool.name);
        }

        await recordExecution(sessionId, command, aiResponse.mode, aiResponse.tools, results);

        broadcast({
            type: 'execution_complete',
            results,
            message: aiResponse.message
        });

        res.json({
            mode: 'COMMAND',
            status: 'success',
            message: aiResponse.message,
            steps: results,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Command execution error:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

app.post('/api/permission/approve', async (req, res) => {
    try {
        const { cacheKey, approved, pendingTools, sessionId } = req.body;
        recordPermissionDecision(cacheKey, approved);

        if (!approved) {
            return res.json({ status: 'denied', message: 'Permission denied.' });
        }

        const results = await executeToolChain(pendingTools, sessionId);
        res.json({ status: 'success', message: 'Operation completed.', steps: results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/memory', async (req, res) => {
    try {
        const sessions = await getRecentSessions(parseInt(req.query.limit) || 10);
        res.json({ sessions, count: sessions.length });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/memory/clear', async (req, res) => {
    try {
        await clearMemory();
        res.json({ message: 'Memory cleared.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/api/context', async (req, res) => {
    try {
        const { getUserProfile } = await import('./src/memory/user-profile.js');
        const { listReminders } = await import('./src/tools/scheduler.js');
        const userProfile = await getUserProfile();
        const remindersData = await listReminders();

        res.json({
            success: true,
            memory: {
                systemState: { mode: 'IDLE', sessionId: 'default' },
                userProfile,
                reminders: remindersData.data || []
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/skills', (req, res) => {
    try {
        res.json({
            skills: skillsManager.getSkillsMetadata(),
            total: skillsManager.getAllSkills().length
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/skills/install', async (req, res) => {
    try {
        let { skillPath } = req.body;
        if (!skillPath) return res.status(400).json({ success: false, error: 'skillPath required' });

        if (skillPath.includes('npx') || skillPath.includes('github.com')) {
            const urlMatch = skillPath.match(/github\.com\/([^\/\s]+)\/([^\/\s]+)/);
            const skillMatch = skillPath.match(/--skill\s+([^\s]+)/);
            if (urlMatch) {
                const owner = urlMatch[1];
                const repo = urlMatch[2];
                const skillName = skillMatch ? skillMatch[1] : repo;
                skillPath = `${owner}/${repo}${skillName !== repo ? `/${skillName}` : ''}`;
            }
        }

        const result = await skillsManager.installSkill(skillPath);
        if (result.success) {
            res.json({
                success: true,
                skill: {
                    name: result.metadata?.name || skillPath,
                    description: result.metadata?.description,
                    triggers: result.metadata?.triggers,
                    path: result.path
                },
                message: `Installed ${result.metadata?.name || skillPath}`
            });
        } else {
            res.json(result);
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.delete('/api/skills/:skillPath(*)', (req, res) => {
    try {
        res.json(skillsManager.removeSkill(req.params.skillPath));
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/skills/search', async (req, res) => {
    try {
        const results = await skillsManager.searchSkillsDirectory(req.query.q || '');
        res.json({ success: true, results });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/skills/details/:skillPath(*)', (req, res) => {
    try {
        const skillPath = req.params.skillPath;
        const content = skillsManager.getSkill(skillPath);
        const metadata = skillsManager.skillMetadata.get(skillPath);
        if (!content) return res.status(404).json({ success: false, error: 'Skill not found' });
        res.json({ success: true, content, metadata });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/tools', (req, res) => {
    res.json({ tools });
});

app.get('/api/health', (req, res) => {
    res.json({
        status: 'online',
        gemini: !!process.env.GEMINI_API_KEY,
        timestamp: new Date().toISOString()
    });
});

import MonkEmailService from './src/email/monk-email-service.js';
import emailConfig from './src/email/config.js';

const emailService = new MonkEmailService(emailConfig);
emailService.initialize().then(() => {
    if (emailConfig.autoReply || emailConfig.pollingInterval) {
        emailService.startPolling(emailConfig.pollingInterval || 5);
    }
}).catch(err => console.error('Failed to init email service:', err));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log('Monk (Killer Edition) Server Active');
    console.log('Port: ' + PORT);
    console.log('Telegram: ' + (process.env.TELEGRAM_BOT_TOKEN ? 'Active' : 'Disabled'));
});
