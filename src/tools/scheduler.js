import schedule from 'node-schedule';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { sendNotification } from '../utils/notifier.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REMINDERS_FILE = path.join(__dirname, '../memory/reminders.json');

const jobs = {};

async function loadReminders() {
    try {
        const data = await fs.readFile(REMINDERS_FILE, 'utf-8');
        const reminders = JSON.parse(data);
        const now = new Date();
        reminders.forEach(r => {
            if (new Date(r.time) > now) {
                scheduleReminder(r.time, r.message, r.id, false);
            }
        });
    } catch (e) {}
}

async function saveReminder(id, time, message) {
    let reminders = [];
    try {
        const data = await fs.readFile(REMINDERS_FILE, 'utf-8');
        reminders = JSON.parse(data);
    } catch (e) {}
    reminders.push({ id, time, message });
    await fs.writeFile(REMINDERS_FILE, JSON.stringify(reminders, null, 2));
}

function scheduleReminder(dateStr, message, existingId = null, save = true) {
    const date = new Date(dateStr);
    const id = existingId || Date.now().toString();

    if (isNaN(date.getTime())) {
        throw new Error('Invalid date: ' + dateStr);
    }

    console.log('Scheduling reminder: ' + message + ' at ' + date.toString());

    const job = schedule.scheduleJob(date, async function() {
        console.log('--- REMINDER EXECUTION ---');
        await sendNotification(message);
    });

    jobs[id] = job;
    if (save) {
        saveReminder(id, dateStr, message);
    }
    return id;
}

export async function setReminder(params) {
    try {
        const time = params.time;
        const message = params.message || params.text || "Reminder!";
        
        const id = scheduleReminder(time, message);
        return {
            success: true,
            message: 'Reminder set for ' + time + ': \"' + message + '\"',
            id: id
        };
    } catch (error) {
        return {
            success: false,
            message: 'Failed to set reminder: ' + error.message
        };
    }
}

export async function listReminders() {
    let reminders = [];
    try {
        const data = await fs.readFile(REMINDERS_FILE, 'utf-8');
        reminders = JSON.parse(data);
    } catch (e) {}
    const now = new Date();
    const active = reminders.filter(r => new Date(r.time) > now);
    if (active.length === 0) return { success: true, message: 'No active reminders.' };
    const list = active.map(r => '[' + r.time + '] ' + r.message).join('\n');
    return { success: true, message: 'Active reminders:\n' + list, data: active };
}

loadReminders();
