#!/usr/bin/env node

import readline from 'readline';
import axios from 'axios';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const API_URL = 'http://localhost:5000/api/command';
const WEBSOCKET_URL = 'ws://localhost:5000';
import WebSocket from 'ws';

// ANSI Colors
const colors = {
    reset: "\x1b[0m",
    bright: "\x1b[1m",
    dim: "\x1b[2m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    blue: "\x1b[34m",
    cyan: "\x1b[36m",
    red: "\x1b[31m",
    gray: "\x1b[90m"
};

console.clear();
console.log(`${colors.cyan}${colors.bright}Monk AI Agent - Terminal Interface${colors.reset}`);
console.log(`${colors.gray}Connecting to server at ${API_URL}...${colors.reset}\n`);

// Setup WebSocket for realtime updates
let ws;
const clientId = Math.random().toString(36).substring(7);

function connectWebSocket() {
    ws = new WebSocket(WEBSOCKET_URL);

    ws.on('open', () => {
        // params: { id }
        ws.send(JSON.stringify({ type: 'identify', id: clientId }));
    });

    ws.on('message', (data) => {
        try {
            const msg = JSON.parse(data);
            // Clear current line if we are typing to show status? 
            // Ideally we print status above or just log it.
            // For simplicity, we'll just log interesting events
            if (msg.type === 'tool_start') {
                process.stdout.write(`\r${colors.yellow}⚡ Executing: ${msg.tool} ${colors.dim}(${JSON.stringify(msg.params)})${colors.reset}\n> `);
            } else if (msg.type === 'tool_end') {
                // process.stdout.write(`\r${colors.green}✓ Finished: ${msg.tool}${colors.reset}\n> `);
            } else if (msg.type === 'error') {
                process.stdout.write(`\r${colors.red}❌ Error: ${msg.error}${colors.reset}\n> `);
            }
        } catch (e) { }
    });

    ws.on('error', (e) => {
        // Silent specific errors or retry
    });
}

connectWebSocket();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: `${colors.green}You:${colors.reset} `
});

rl.prompt();

rl.on('line', async (line) => {
    const input = line.trim();

    if (!input) {
        rl.prompt();
        return;
    }

    if (input.toLowerCase() === 'exit' || input.toLowerCase() === 'quit') {
        process.exit(0);
    }

    if (input.toLowerCase() === 'clear') {
        console.clear();
        rl.prompt();
        return;
    }

    try {
        // Show "thinking" indicator
        process.stdout.write(`${colors.blue}Monk is thinking...${colors.reset}`);

        const response = await axios.post(API_URL, {
            command: input,
            clientId: clientId
        });

        // Clear "thinking"
        readline.clearLine(process.stdout, 0);
        readline.cursorTo(process.stdout, 0);

        const data = response.data;

        if (data.success) {
            console.log(`\n${colors.cyan}Monk:${colors.reset} ${data.message}\n`);

            if (data.executedTools && data.executedTools.length > 0) {
                console.log(`${colors.gray}Tools used: ${data.executedTools.map(t => t.tool).join(', ')}${colors.reset}`);
            }
        } else {
            console.log(`\n${colors.red}Error:${colors.reset} ${data.message}\n`);
        }

    } catch (error) {
        readline.clearLine(process.stdout, 0);
        readline.cursorTo(process.stdout, 0);

        if (error.code === 'ECONNREFUSED') {
            console.log(`${colors.red}Error: Could not connect to Monk server.${colors.reset}`);
            console.log(`${colors.yellow}Make sure the server is running with 'npm run dev'${colors.reset}`);
        } else {
            console.log(`${colors.red}Error: ${error.message}${colors.reset}`);
        }
    }

    rl.prompt();
});

rl.on('close', () => {
    console.log(`\n${colors.gray}Goodbye!${colors.reset}`);
    process.exit(0);
});
