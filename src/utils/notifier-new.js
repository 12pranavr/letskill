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
            await telegramBot.sendMessage(targetId, '🔔 *REMINDER*: ' + messageText, { parse_mode: 'Markdown' });        } catch (error) {
            console.error('Failed to send Telegram notification:', error.message);
            // Don't re-throw - this is a notification, not critical path
        }
    }
}
