import nodemailer from 'nodemailer';
import { google } from 'googleapis';
// import { simpleParser } from 'mailparser';

class EmailHandler {
    constructor(config) {
        this.config = config;
        this.transporter = null;
        this.gmail = null;
        this.oauth2Client = null;
    }

    /**
     * Initialize Gmail OAuth2 client
     */
    async initializeOAuth() {
        const { clientId, clientSecret, redirectUri, refreshToken } = this.config.oauth;

        this.oauth2Client = new google.auth.OAuth2(
            clientId,
            clientSecret,
            redirectUri
        );

        this.oauth2Client.setCredentials({
            refresh_token: refreshToken
        });

        // Get access token
        const accessToken = await this.oauth2Client.getAccessToken();

        // Initialize Gmail API
        this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

        // Initialize transporter with OAuth2
        this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                type: 'OAuth2',
                user: this.config.email,
                clientId: clientId,
                clientSecret: clientSecret,
                refreshToken: refreshToken,
                accessToken: accessToken.token
            }
        });

        console.log('✅ Email handler initialized with OAuth2');
    }

    /**
     * Initialize with simple SMTP (less secure, easier setup)
     */
    async initializeSimple() {
        this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: this.config.email,
                pass: this.config.password // App password
            }
        });

        // For reading emails with simple auth, we need IMAP. 
        // However, the provided code uses Google API for reading even in simple mode? 
        // Wait, the user's provided code calls `this.gmail.users.messages.list` which requires OAuth2 or API Key with specific setup.
        // If using App Password, standard nodemailer works for sending, but for reading we'd need 'imap' package or similar, 
        // OR we need to use the Gmail API with the API Key/OAuth for reading regardless.
        // The user's code assumes `this.gmail` is available for `fetchUnreadEmails`.
        // In `initializeSimple`, `this.gmail` is NOT initialized.
        // This is a logic gap in the user's provided snippet.
        // I will add a FIXME/TODO or try to fix it. 
        // Since `googleapis` requires auth to read user messages, simple SMTP (App Password) doesn't give access to Gmail API.
        // I'll stick to the user's code but add a check/warning. 
        // Actually, maybe I should implement IMAP for the simple case?
        // User requested "work on that" structure. I should implement it as is but maybe add a comment.

        console.log('✅ Email handler initialized with SMTP');
    }

    /**
     * Send an email
     */
    async sendEmail({ to, subject, body, html, cc, bcc, attachments }) {
        try {
            if (!this.transporter) throw new Error('Transporter not initialized');

            const mailOptions = {
                from: this.config.email,
                to: to,
                subject: subject,
                text: body,
                html: html || null,
                cc: cc || null,
                bcc: bcc || null,
                attachments: attachments || null
            };

            const info = await this.transporter.sendMail(mailOptions);

            console.log('✅ Email sent successfully:', info.messageId);
            return {
                success: true,
                messageId: info.messageId,
                response: info.response
            };
        } catch (error) {
            console.error('❌ Error sending email:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Fetch unread emails
     */
    async fetchUnreadEmails(maxResults = 10) {
        try {
            if (!this.gmail) {
                console.warn('⚠️ Gmail API not initialized. Cannot fetch emails without OAuth2.');
                return [];
            }

            const response = await this.gmail.users.messages.list({
                userId: 'me',
                q: 'is:unread',
                maxResults: maxResults
            });

            const messages = response.data.messages || [];
            const emails = [];

            for (const message of messages) {
                const email = await this.getEmailDetails(message.id);
                if (email) emails.push(email);
            }

            return emails;
        } catch (error) {
            console.error('❌ Error fetching emails:', error);
            return [];
        }
    }

    /**
     * Get detailed email information
     */
    async getEmailDetails(messageId) {
        try {
            if (!this.gmail) return null;

            const response = await this.gmail.users.messages.get({
                userId: 'me',
                id: messageId,
                format: 'full'
            });

            const headers = response.data.payload.headers;
            const getHeader = (name) => {
                const header = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
                return header ? header.value : '';
            };

            // Get email body
            let body = '';
            if (response.data.payload.body.data) {
                body = Buffer.from(response.data.payload.body.data, 'base64').toString('utf-8');
            } else if (response.data.payload.parts) {
                const textPart = response.data.payload.parts.find(part => part.mimeType === 'text/plain');
                if (textPart && textPart.body.data) {
                    body = Buffer.from(textPart.body.data, 'base64').toString('utf-8');
                } else {
                    // Fallback to HTML part if text is missing, or just empty
                    // logic could be expanded here
                }
            }

            return {
                id: messageId,
                threadId: response.data.threadId,
                from: getHeader('From'),
                to: getHeader('To'),
                subject: getHeader('Subject'),
                date: getHeader('Date'),
                body: body.trim(),
                snippet: response.data.snippet
            };
        } catch (error) {
            console.error('❌ Error getting email details:', error);
            return null;
        }
    }

    /**
     * Reply to an email
     */
    async replyToEmail({ messageId, threadId, replyBody, replyHtml }) {
        try {
            // Get original email details
            const originalEmail = await this.getEmailDetails(messageId);

            if (!originalEmail) {
                // If we can't fetch details (e.g. no Gmail API), we can't easily thread it correctly 
                // without the user providing the "To" address manually.
                // For now, assuming OAuth2 is used for reading.
                throw new Error('Could not fetch original email to reply to');
            }

            // Extract sender email from "Name <email@domain.com>" format
            const toMatch = originalEmail.from.match(/<(.+?)>/);
            const toEmail = toMatch ? toMatch[1] : originalEmail.from;

            const subject = originalEmail.subject.startsWith('Re:')
                ? originalEmail.subject
                : `Re: ${originalEmail.subject}`;

            // Create reply with proper threading headers
            const mailOptions = {
                from: this.config.email,
                to: toEmail,
                subject: subject,
                text: replyBody,
                html: replyHtml || null,
                inReplyTo: messageId,
                references: messageId
            };

            const info = await this.transporter.sendMail(mailOptions);

            // Mark original email as read
            await this.markAsRead(messageId);

            console.log('✅ Reply sent successfully:', info.messageId);
            return {
                success: true,
                messageId: info.messageId,
                repliedTo: toEmail
            };
        } catch (error) {
            console.error('❌ Error replying to email:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Mark email as read
     */
    async markAsRead(messageId) {
        try {
            if (!this.gmail) return;

            await this.gmail.users.messages.modify({
                userId: 'me',
                id: messageId,
                requestBody: {
                    removeLabelIds: ['UNREAD']
                }
            });
            console.log('✅ Marked email as read:', messageId);
        } catch (error) {
            console.error('❌ Error marking email as read:', error);
        }
    }

    /**
     * Auto-reply with AI-generated response
     */
    async autoReply({ messageId, threadId, aiResponse }) {
        return await this.replyToEmail({
            messageId,
            threadId,
            replyBody: aiResponse
        });
    }

    /**
     * Search emails
     */
    async searchEmails(query, maxResults = 10) {
        try {
            if (!this.gmail) return [];

            const response = await this.gmail.users.messages.list({
                userId: 'me',
                q: query,
                maxResults: maxResults
            });

            const messages = response.data.messages || [];
            const emails = [];

            for (const message of messages) {
                const email = await this.getEmailDetails(message.id);
                if (email) emails.push(email);
            }

            return emails;
        } catch (error) {
            console.error('❌ Error searching emails:', error);
            return [];
        }
    }

    /**
     * Delete email
     */
    async deleteEmail(messageId) {
        try {
            if (!this.gmail) return { success: false, error: 'Gmail API not initialized' };

            await this.gmail.users.messages.trash({
                userId: 'me',
                id: messageId
            });
            console.log('✅ Email moved to trash:', messageId);
            return { success: true };
        } catch (error) {
            console.error('❌ Error deleting email:', error);
            return { success: false, error: error.message };
        }
    }
}

export default EmailHandler;
