import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MEMORY_FILE = path.join(__dirname, 'memory-store.json');

// Initialize memory structure
let memory = {
    sessions: [],
    preferences: {},
    patterns: {}
};

// Load memory on startup
async function loadMemory() {
    try {
        const data = await fs.readFile(MEMORY_FILE, 'utf-8');
        memory = JSON.parse(data);
    } catch (error) {
        // File doesn't exist yet, use default
        console.log('Creating new memory store');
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

export async function recordExecution(sessionId, command, mode, tools, results) {
    const execution = {
        timestamp: new Date().toISOString(),
        sessionId,
        command,
        mode,
        tools,
        results,
        success: results.every(r => r.success)
    };

    memory.sessions.push(execution);

    // Keep only last 100 sessions
    if (memory.sessions.length > 100) {
        memory.sessions = memory.sessions.slice(-100);
    }

    await saveMemory();
}

export async function getRecentSessions(limit = 10) {
    await loadMemory();
    return memory.sessions.slice(-limit).reverse();
}

export async function learnPreference(key, value) {
    memory.preferences[key] = value;
    await saveMemory();
}

export async function getPreferences() {
    await loadMemory();
    return memory.preferences;
}

export async function trackPattern(pattern) {
    if (!memory.patterns[pattern]) {
        memory.patterns[pattern] = 0;
    }
    memory.patterns[pattern]++;
    await saveMemory();
}

export async function getTopPatterns(limit = 5) {
    await loadMemory();
    return Object.entries(memory.patterns)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([pattern, count]) => ({ pattern, count }));
}

export async function clearMemory() {
    memory = {
        sessions: [],
        preferences: {},
        patterns: {}
    };
    await saveMemory();
}

// Initialize on module load
loadMemory();
