import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import GeminiClient from './src/ai/gemini-client.js';
import { executeToolChain } from './src/tools/executor.js';
import { recordPermissionDecision } from './src/security/permission-manager.js';
import { recordExecution, getRecentSessions, clearMemory } from './src/memory/context-manager.js';
import { getAllTools } from './src/tools/registry.js';
import { randomBytes } from 'crypto';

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

// WebSocket connections
const clients = new Map();

wss.on('connection', (ws) => {
    const clientId = randomBytes(16).toString('hex');
    clients.set(clientId, ws);

    console.log(`Client connected: ${clientId}`);

    ws.on('close', () => {
        clients.delete(clientId);
        console.log(`Client disconnected: ${clientId}`);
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

// Execute command
app.post('/api/command', async (req, res) => {
    try {
        const { command, sessionId = 'default' } = req.body;

        if (!command) {
            return res.status(400).json({ error: 'Command is required' });
        }

        console.log(`Command received: ${command}`);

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

// Get available tools
app.get('/api/tools', (req, res) => {
    const tools = getAllTools();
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
    console.log(`
╔════════════════════════════════════════╗
║         SystemAI Server Active         ║
╚════════════════════════════════════════╝

Port: ${PORT}
Gemini Model: ${process.env.GEMINI_MODEL}
WebSocket: Enabled

Ready to receive commands...
  `);
});
