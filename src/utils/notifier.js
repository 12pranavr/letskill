import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONFIG_FILE = path.join(__dirname, '../../config.json');

let telegramBot = null;
let defaultChatId = null;

export function registerBot(bot) {
    telegramBot = bot;
    console.log('Notifier: Telegram Bot registered.');
}

export async function setChatId(chatId) {
    defaultChatId = chatId;
    try {
        await fs.writeFile(CONFIG_FILE, JSON.stringify({ defaultChatId }), 'utf-8');
    } catch (e) { }
}

export async function loadConfig() {
    try {
        const data = await fs.readFile(CONFIG_FILE, 'utf-8');
        const config = JSON.parse(data);
        defaultChatId = config.defaultChatId;
    } catch (e) { }
}

export async function sendNotification(message, chatId = null) {
    const targetId = chatId || defaultChatId;

    // Convert message to string if it's an object
    let messageText = message;
    if (typeof message === 'object' && message !== null) {
        messageText = JSON.stringify(message);
    } else if (!message) {
        console.warn('sendNotification called with empty message, skipping');
        return; // Don't send empty messages
    }

    messageText = String(messageText).trim();

    // Validate message is not empty after processing
    if (!messageText || messageText === '[object Object]') {
        console.warn('sendNotification: Invalid message format, skipping');
        return;
    }

    console.log('--- NOTIFICATION ---');
    console.log(messageText);

    if (telegramBot && targetId) {
        try {
            await telegramBot.sendMessage(targetId, '🔔 *REMINDER*: ' + messageText, { parse_mode: 'Markdown' });
        } catch (error) {
            console.error('Failed to send Telegram notification:', error.message);
            // Don't re-throw - this is a notification, not critical path
        }
    }
}

loadConfig();
