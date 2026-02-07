import fs from 'fs-extra';
import path from 'path';

export class HeartbeatManager {
    constructor(workspace, agent, intervalMinutes = 30) {
        this.workspace = workspace;
        this.agent = agent;
        this.interval = intervalMinutes * 60 * 1000;
        this.timer = null;
        this.notificationCallback = null;
    }

    setNotificationCallback(callback) {
        this.notificationCallback = callback;
    }

    start() {
        console.log(`[Heartbeat] Started. Checking every ${this.interval / 60000} minutes.`);
        // Run immediately on start
        this.beat();

        this.timer = setInterval(() => this.beat(), this.interval);
    }

    stop() {
        if (this.timer) clearInterval(this.timer);
    }

    async beat() {
        console.log('[Heartbeat] Thump-thump...');

        try {
            const heartbeatFile = 'HEARTBEAT.md';
            const content = await this.workspace.readFile(heartbeatFile);

            if (!content) return;

            // Simple parser: Find unchecked items "- [ ] Task"
            // We assume standard markdown checklist format
            const lines = content.split('\n');
            const tasks = [];

            for (const line of lines) {
                const match = line.match(/^\s*-\s*\[ \]\s*(.+)$/);
                if (match) {
                    tasks.push(match[1].trim());
                }
            }

            if (tasks.length === 0) {
                console.log('[Heartbeat] No pending tasks.');
                return;
            }

            console.log(`[Heartbeat] Found ${tasks.length} pending tasks:`, tasks);

            // Execute the first task found to avoid overloading
            const task = tasks[0];

            if (this.notificationCallback) {
                this.notificationCallback(`Autonomously starting task: ${task}`, task);
            }

            // Execute task using agent
            // We create a fleeting session for this
            const sessionId = `heartbeat_${Date.now()}`;
            await this.agent.chat(sessionId, `[SYSTEM: HEARTBEAT TASK]\nPlease execute this maintenance task: ${task}\n\nUpdate the HEARTBEAT.md file when done.`);

        } catch (error) {
            console.error('[Heartbeat] Error:', error);
        }
    }
}
