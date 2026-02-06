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
import skillsManager from './src/skills/skills-manager.js';

dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Gemini client
const gemini = new GeminiClient(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_MODEL
);

// --- INITIALIZE TELEGRAM BOT ---
if (process.env.TELEGRAM_BOT_TOKEN) {
    initTelegramGateway(
        process.env.TELEGRAM_BOT_TOKEN,
        process.env.GEMINI_API_KEY,
        process.env.GEMINI_MODEL
    );
}

// WebSocket connections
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
        if (client.readyState === 1) { // WebSocket.OPEN
            client.send(JSON.stringify(message));
        }
    });
}

// Routes

// Initialize Advanced Agent
import { AdvancedGeminiAgent } from './src/agent/advanced-agent.js';
const advancedAgent = new AdvancedGeminiAgent(
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_MODEL
);

// Execute command
app.post('/api/command', async (req, res) => {
    try {
        const { command, sessionId = 'default' } = req.body;

        if (!command) {
            return res.status(400).json({ error: 'Command is required' });
        }

        console.log('Command received: ' + command);

        // SMART ROUTING: Check for Advanced Control Keywords
        const controlKeywords = ['volume', 'brightness', 'scroll', 'click', 'type', 'move mouse', 'open app', 'close window', 'press key'];
        const isControlTask = controlKeywords.some(keyword => command.toLowerCase().includes(keyword));

        // CHECK FOR ADVANCED CONTROL MODE
        if (isControlTask || command.toLowerCase().startsWith('control:') || command.toLowerCase().startsWith('mcp:')) {
            broadcast({ type: 'status', message: 'Processing with Advanced Agent...' });
            const goal = command.replace(/^(control:|mcp:)/i, '').trim();

            // We need a mock "bot" object to capture messages since AdvancedAgent expects one
            // This allows us to return the chat log as the response
            const logs = [];
            const mockBot = {
                sendMessage: async (chatId, text) => {
                    console.log(`[AdvancedLog] ${text}`);
                    logs.push({ message: text, timestamp: new Date().toISOString() });
                    // Broadcast progress
                    broadcast({ type: 'log', message: text });
                }
            };

            await advancedAgent.executeGoal(goal, sessionId, mockBot);

            return res.json({
                mode: 'ADVANCED',
                status: 'success',
                logs: logs,
                message: 'Advanced command executed.'
            });
        }

        // Record user command for pattern learning
        await recordCommand(command);

        // Send to Gemini for processing
        broadcast({ type: 'status', message: 'Processing command...' });

        const aiResponse = await gemini.processCommand(command);

        console.log('AI Response:', aiResponse);

        // If chat mode, return immediately
        if (aiResponse.mode === 'CHAT') {
            return res.json({
                mode: 'CHAT',
                message: aiResponse.message,
                timestamp: new Date().toISOString()
            });
        }

        // Execute tools
        broadcast({ type: 'status', message: 'Executing tools...' });

        const results = await executeToolChain(aiResponse.tools, sessionId);

        // Record tool usage for pattern learning
        for (const tool of aiResponse.tools || []) {
            await recordToolUsage(tool.name);
        }

        // Check if any tool requires approval
        const requiresApproval = results.find(r => r.requiresApproval);

        if (requiresApproval) {
            return res.json({
                mode: 'COMMAND',
                requiresApproval: true,
                permissionData: requiresApproval.permissionData,
                pendingTools: aiResponse.tools,
                sessionId
            });
        }

        // Record execution
        await recordExecution(sessionId, command, aiResponse.mode, aiResponse.tools, results);

        // Broadcast completion
        broadcast({
            type: 'execution_complete',
            results,
            message: aiResponse.message
        });

        // Return results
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

// Approve permission and execute
app.post('/api/permission/approve', async (req, res) => {
    try {
        const { cacheKey, approved, pendingTools, sessionId } = req.body;

        // Record decision
        recordPermissionDecision(cacheKey, approved);

        if (!approved) {
            return res.json({
                status: 'denied',
                message: 'Permission denied by user.'
            });
        }

        // Execute tools
        const results = await executeToolChain(pendingTools, sessionId);

        res.json({
            status: 'success',
            message: 'Operation completed.',
            steps: results
        });

    } catch (error) {
        console.error('Permission approval error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Get recent command history
app.get('/api/memory', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const sessions = await getRecentSessions(limit);

        res.json({
            sessions,
            count: sessions.length
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Clear memory
app.post('/api/memory/clear', async (req, res) => {
    try {
        await clearMemory();
        res.json({ message: 'Memory cleared successfully.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get system context (user profile + reminders)
app.get('/api/context', async (req, res) => {
    try {
        const { getUserProfile } = await import('./src/memory/user-profile.js');
        const { listReminders } = await import('./src/tools/scheduler.js');

        const userProfile = await getUserProfile();
        const remindersData = await listReminders();
        const reminders = remindersData.data || [];

        res.json({
            success: true,
            memory: {
                systemState: {
                    mode: 'IDLE',
                    sessionId: 'default'
                },
                userProfile,
                reminders
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// ===== SKILLS API ENDPOINTS =====

// List all installed skills
app.get('/api/skills', (req, res) => {
    try {
        const skills = skillsManager.listSkills();
        res.json({ success: true, skills });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Install a skill
app.post('/api/skills/install', async (req, res) => {
    try {
        let { skillPath } = req.body;

        if (!skillPath) {
            return res.status(400).json({ success: false, error: 'skillPath is required' });
        }

        // Parse NPX command format: "npx skills add https://github.com/owner/repo --skill name"
        if (skillPath.includes('npx') || skillPath.includes('github.com')) {
            const urlMatch = skillPath.match(/github\.com\/([^\/\s]+)\/([^\/\s]+)/);
            const skillMatch = skillPath.match(/--skill\s+([^\s]+)/);

            if (urlMatch) {
                const owner = urlMatch[1];
                const repo = urlMatch[2];
                const skillName = skillMatch ? skillMatch[1] : repo;

                // Convert to expected format: owner/repo/skill-name
                skillPath = `${owner}/${repo}${skillName !== repo ? `/${skillName}` : ''}`;
            }
        }

        const result = await skillsManager.installSkill(skillPath);

        // Transform response to match frontend expectations
        if (result.success) {
            res.json({
                success: true,
                skill: {
                    name: result.metadata?.name || skillPath,
                    description: result.metadata?.description,
                    triggers: result.metadata?.triggers,
                    path: result.path
                },
                message: `Successfully installed ${result.metadata?.name || skillPath}`
            });
        } else {
            res.json(result);
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Remove a skill
app.delete('/api/skills/:skillPath(*)', (req, res) => {
    try {
        const skillPath = req.params.skillPath;
        const result = skillsManager.removeSkill(skillPath);
        res.json(result);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Search for skills
app.get('/api/skills/search', async (req, res) => {
    try {
        const { q } = req.query;
        const results = await skillsManager.searchSkillsDirectory(q || '');
        res.json({ success: true, results });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get skill details
app.get('/api/skills/details/:skillPath(*)', (req, res) => {
    try {
        const skillPath = req.params.skillPath;
        const content = skillsManager.getSkill(skillPath);
        const metadata = skillsManager.skillMetadata.get(skillPath);

        if (!content) {
            return res.status(404).json({ success: false, error: 'Skill not found' });
        }

        res.json({ success: true, content, metadata });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get available tools
app.get('/api/tools', (req, res) => {
    res.json({ tools });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'online',
        gemini: !!process.env.GEMINI_API_KEY,
        timestamp: new Date().toISOString()
    });
});

// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log('Monk by Gemini Server Active');
    console.log('Port: ' + PORT);
    console.log('Telegram: ' + (process.env.TELEGRAM_BOT_TOKEN ? 'Active' : 'Disabled'));
});
