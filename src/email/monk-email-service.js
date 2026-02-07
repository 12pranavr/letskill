import EmailHandler from './email-handler.js';
import GeminiEmailAI from './gemini-email-ai.js';

class MonkEmailService {
    constructor(config) {
        this.config = config;
        this.emailHandler = new EmailHandler(config.email);
        this.geminiAI = new GeminiEmailAI(config.geminiApiKey);
        this.autoReplyEnabled = config.autoReply || false;
        this.autoReplyRules = config.autoReplyRules || {};
        this.pollingInterval = null;
    }

    /**
     * Initialize the email service
     */
    async initialize() {
        try {
            // Initialize email handler (OAuth or Simple)
            if (this.config.email.oauth) {
                await this.emailHandler.initializeOAuth();
            } else {
                await this.emailHandler.initializeSimple();
            }

            console.log('✅ Monk Email Service initialized');
            return { success: true };
        } catch (error) {
            console.error('❌ Error initializing email service:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Send a new email with optional AI assistance
     */
    async sendEmail(params) {
        const { to, subject, generateBody, bodyPrompt, body, html, cc, bcc, attachments } = params;

        let finalBody = body;
        let finalHtml = html;

        // Generate body with AI if requested
        if (generateBody && bodyPrompt) {
            console.log('🤖 Generating email body with AI...');
            const aiResult = await this.geminiAI.generateEmailResponse(bodyPrompt, {
                tone: params.tone || 'professional',
                length: params.length || 'medium'
            });

            if (aiResult.success) {
                finalBody = aiResult.response;
            } else {
                console.error('⚠️ AI generation failed, using provided body or prompt');
                finalBody = body || bodyPrompt;
            }
        }

        // Send the email
        return await this.emailHandler.sendEmail({
            to,
            subject,
            body: finalBody,
            html: finalHtml,
            cc,
            bcc,
            attachments
        });
    }

    /**
     * Process unread emails and auto-reply if enabled
     */
    async processUnreadEmails() {
        try {
            const emails = await this.emailHandler.fetchUnreadEmails(10);

            console.log(`📧 Found ${emails.length} unread emails`);

            const processedEmails = [];
            for (const email of emails) {
                const processed = await this.processEmail(email);
                processedEmails.push(processed);
            }

            return { success: true, processed: processedEmails, count: emails.length };
        } catch (error) {
            console.error('❌ Error processing emails:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Process individual email with AI analysis
     */
    async processEmail(email) {
        console.log(`\n📩 Processing email from: ${email.from}`);
        console.log(`   Subject: ${email.subject}`);

        // Analyze email with AI
        const urgency = await this.geminiAI.classifyEmailUrgency(email.body);
        const intent = await this.geminiAI.detectIntent(email.body);
        const summary = await this.geminiAI.summarizeEmail(email.body);

        console.log(`   Urgency: ${urgency.urgency} - ${urgency.reason}`);
        console.log(`   Intent: ${intent.intent} - ${intent.explanation}`);
        console.log(`   Summary: ${summary}`);

        // Store email metadata for later use
        const emailMetadata = {
            ...email,
            urgency,
            intent,
            summary,
            processedAt: new Date().toISOString()
        };

        // Check if auto-reply should be triggered
        if (this.shouldAutoReply(emailMetadata)) {
            await this.autoReplyToEmail(emailMetadata);
        }

        return emailMetadata;
    }

    /**
     * Determine if email should receive auto-reply
     */
    shouldAutoReply(emailMetadata) {
        if (!this.autoReplyEnabled) return false;

        const rules = this.autoReplyRules;

        // Skip if from specific domains
        if (rules.skipDomains) {
            const fromDomain = emailMetadata.from.split('@')[1]?.replace('>', '');
            if (rules.skipDomains.some(domain => fromDomain?.includes(domain))) {
                console.log('   ⏭️  Skipping auto-reply (domain in skip list)');
                return false;
            }
        }

        // Only reply to specific urgency levels
        if (rules.urgencyLevels) {
            if (!rules.urgencyLevels.includes(emailMetadata.urgency.urgency)) {
                console.log('   ⏭️  Skipping auto-reply (urgency level not in list)');
                return false;
            }
        }

        // Only reply to specific intents
        if (rules.intents) {
            if (!rules.intents.includes(emailMetadata.intent.intent)) {
                console.log('   ⏭️  Skipping auto-reply (intent not in list)');
                return false;
            }
        }

        return true;
    }

    /**
     * Auto-reply to email with AI-generated response
     */
    async autoReplyToEmail(emailMetadata) {
        console.log('   🤖 Generating auto-reply...');

        const responseOptions = {
            tone: this.autoReplyRules.tone || 'professional',
            length: this.autoReplyRules.length || 'medium',
            context: this.autoReplyRules.context || '',
            instructions: this.autoReplyRules.instructions || ''
        };

        const aiResponse = await this.geminiAI.generateEmailResponse(
            emailMetadata.body,
            responseOptions
        );

        if (aiResponse.success) {
            const replyResult = await this.emailHandler.autoReply({
                messageId: emailMetadata.id,
                threadId: emailMetadata.threadId,
                aiResponse: aiResponse.response
            });

            if (replyResult.success) {
                console.log('   ✅ Auto-reply sent successfully');
            } else {
                console.log('   ❌ Auto-reply failed:', replyResult.error);
            }

            return replyResult;
        } else {
            console.log('   ❌ AI response generation failed');
            return { success: false, error: 'AI generation failed' };
        }
    }

    /**
     * Manually reply to email
     */
    async replyToEmail({ messageId, threadId, replyBody, generateReply, replyPrompt }) {
        let finalReplyBody = replyBody;

        // Generate reply with AI if requested
        if (generateReply && replyPrompt) {
            console.log('🤖 Generating reply with AI...');
            const aiResult = await this.geminiAI.generateEmailResponse(replyPrompt, {
                tone: 'professional',
                length: 'medium'
            });

            if (aiResult.success) {
                finalReplyBody = aiResult.response;
            }
        }

        return await this.emailHandler.replyToEmail({
            messageId,
            threadId,
            replyBody: finalReplyBody
        });
    }

    /**
     * Start polling for new emails
     */
    startPolling(intervalMinutes = 5) {
        console.log(`🔄 Starting email polling (every ${intervalMinutes} minutes)`);

        // Initial poll
        this.processUnreadEmails();

        this.pollingInterval = setInterval(async () => {
            console.log('\n⏰ Polling for new emails...');
            await this.processUnreadEmails();
        }, intervalMinutes * 60 * 1000);
    }

    /**
     * Stop polling
     */
    stopPolling() {
        if (this.pollingInterval) {
            clearInterval(this.pollingInterval);
            console.log('⏸️  Email polling stopped');
        }
    }

    /**
     * Search emails
     */
    async searchEmails(query, maxResults = 10) {
        return await this.emailHandler.searchEmails(query, maxResults);
    }

    /**
     * Get email summary with AI
     */
    async getEmailSummary(messageId) {
        const email = await this.emailHandler.getEmailDetails(messageId);
        if (!email) {
            return { success: false, error: 'Email not found' };
        }

        const summary = await this.geminiAI.summarizeEmail(email.body);
        const actionItems = await this.geminiAI.extractActionItems(email.body);

        return {
            success: true,
            email,
            summary,
            actionItems
        };
    }
}

export default MonkEmailService;
