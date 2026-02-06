import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MEMORY_FILE = path.join(__dirname, 'memory-store.json');
const LOGS_DIR = path.join(__dirname, 'logs');

// Ensure logs directory exists
(async () => {
    try {
        await fs.mkdir(LOGS_DIR, { recursive: true });
    } catch (e) {}
})();

let memory = {
    recent: [],
    preferences: {},
    patterns: {}
};

async function loadMemory() {
    try {
        const data = await fs.readFile(MEMORY_FILE, 'utf-8');
        const parsed = JSON.parse(data);
        memory = {
            recent: parsed.recent || [],
            preferences: parsed.preferences || {},
            patterns: parsed.patterns || {}
        };
    } catch (error) {
        console.log('Creating/Resetting memory store');
        await saveMemory();
    }
}

async function saveMemory() {
    try {
        await fs.writeFile(MEMORY_FILE, JSON.stringify(memory, null, 2), 'utf-8');
    } catch (error) {
        console.error('Failed to save memory:', error);
    }
}

async function appendToLog(execution) {
    const today = new Date().toISOString().split('T')[0];
    const logFile = path.join(LOGS_DIR, today + '.json');
    
    let dailyLogs = [];
    try {
        const data = await fs.readFile(logFile, 'utf-8');
        dailyLogs = JSON.parse(data);
    } catch (e) {}

    dailyLogs.push(execution);
    await fs.writeFile(logFile, JSON.stringify(dailyLogs, null, 2), 'utf-8');
}

export async function recordExecution(sessionId, command, mode, tools, results) {
    if (!memory.recent) memory.recent = [];
    
    const execution = {
        timestamp: new Date().toISOString(),
        sessionId,
        command,
        mode,
        tools,
        results,
        success: results ? results.every(r => r.success) : false
    };

    memory.recent.push(execution);
    if (memory.recent.length > 20) {
        memory.recent.shift();
    }

    await appendToLog(execution);
    await saveMemory();
}

export async function getRecentSessions(limit = 10) {
    await loadMemory();
    return memory.recent.slice(-limit).reverse();
}

export async function searchHistory(query) {
    try {
        const files = await fs.readdir(LOGS_DIR);
        let matches = [];

        for (const file of files) {
            if (!file.endsWith('.json')) continue;
            const content = await fs.readFile(path.join(LOGS_DIR, file), 'utf-8');
            const logs = JSON.parse(content);
            const found = logs.filter(log => 
                (log.command && log.command.toLowerCase().includes(query.toLowerCase())) ||
                (log.results && JSON.stringify(log.results).toLowerCase().includes(query.toLowerCase()))
            );
            matches = matches.concat(found);
        }
        return matches.slice(-5);
    } catch (e) {
        return [];
    }
}

export async function learnPreference(key, value) {
    memory.preferences[key] = value;
    await saveMemory();
}

export async function getPreferences() {
    await loadMemory();
    return memory.preferences;
}

export async function clearMemory() {
    memory = { recent: [], preferences: {}, patterns: {} };
    await saveMemory();
}

loadMemory();
