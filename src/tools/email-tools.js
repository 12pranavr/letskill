import MonkEmailService from '../email/monk-email-service.js';
import config from '../email/config.js';

let emailService = null;

async function getEmailService() {
    if (!emailService) {
        emailService = new MonkEmailService(config);
        const result = await emailService.initialize();
        if (!result.success) {
            console.error('❌ Failed to initialize Email Service in tools:', result.error);
        }
    }
    return emailService;
}

/**
 * Send an email
 */
async function sendEmail(params) {
    try {
        const service = await getEmailService();
        const result = await service.sendEmail(params);
        return {
            success: result.success,
            message: result.success ? `Email sent to ${params.to}` : `Failed to send email: ${result.error}`,
            data: result
        };
    } catch (error) {
        return { success: false, message: `Email tool error: ${error.message}` };
    }
}

/**
 * Check unread emails
 */
async function checkEmails(params = {}) {
    try {
        const service = await getEmailService();
        const result = await service.processUnreadEmails();

        if (result.success) {
            return {
                success: true,
                message: `Processed ${result.count} unread emails.`,
                data: result.processed
            };
        } else {
            return { success: false, message: `Failed to check emails: ${result.error}` };
        }
    } catch (error) {
        return { success: false, message: `Email tool error: ${error.message}` };
    }
}

/**
 * Reply to an email
 */
async function replyEmail(params) {
    try {
        const service = await getEmailService();
        const result = await service.replyToEmail(params);
        return {
            success: result.success,
            message: result.success ? `Reply sent successfully.` : `Failed to reply: ${result.error}`,
            data: result
        };
    } catch (error) {
        return { success: false, message: `Email tool error: ${error.message}` };
    }
}

/**
 * Search emails
 */
async function searchEmails(params) {
    try {
        const service = await getEmailService();
        const results = await service.searchEmails(params.query, params.maxResults);
        return {
            success: true,
            message: `Found ${results.length} emails.`,
            data: results
        };
    } catch (error) {
        return { success: false, message: `Email tool error: ${error.message}` };
    }
}

export {
    sendEmail,
    checkEmails,
    replyEmail,
    searchEmails
};
