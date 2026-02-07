import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiEmailAI {
    constructor(apiKey) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        // Use gemini-2.0-flash-exp if available, else standard model. 
        // The user's code had gemini-pro, but project uses 2.0-flash.
        // I will use 'gemini-2.0-flash-exp' to align with the project.
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });
    }

    /**
     * Generate email response based on context
     */
    async generateEmailResponse(emailContent, options = {}) {
        const {
            tone = 'professional',
            length = 'medium',
            context = '',
            instructions = ''
        } = options;

        const prompt = this.buildPrompt(emailContent, tone, length, context, instructions);

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            return {
                success: true,
                response: text.trim()
            };
        } catch (error) {
            console.error('❌ Error generating email response:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Build prompt for email response generation
     */
    buildPrompt(emailContent, tone, length, context, instructions) {
        let prompt = `You are an intelligent email assistant. Generate a ${tone} email response.\n\n`;

        prompt += `Original Email:\n${emailContent}\n\n`;

        if (context) {
            prompt += `Additional Context:\n${context}\n\n`;
        }

        if (instructions) {
            prompt += `Special Instructions:\n${instructions}\n\n`;
        }

        prompt += `Requirements:\n`;
        prompt += `- Tone: ${tone}\n`;
        prompt += `- Length: ${length} (short: 2-3 sentences, medium: 4-6 sentences, long: 7+ sentences)\n`;
        prompt += `- Be polite and professional\n`;
        prompt += `- Address the main points from the original email\n`;
        prompt += `- Don't include a subject line\n`;
        prompt += `- Don't include sender/receiver information\n`;
        prompt += `- Just provide the email body text\n\n`;
        prompt += `Generated Response:`;

        return prompt;
    }

    /**
     * Classify email urgency
     */
    async classifyEmailUrgency(emailContent) {
        const prompt = `Analyze this email and classify its urgency level (low, medium, high, critical).
Also provide a brief reason for your classification.

Email:
${emailContent}

Respond in JSON format:
{
  "urgency": "low|medium|high|critical",
  "reason": "brief explanation"
}`;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // Extract JSON from response
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }

            return { urgency: 'medium', reason: 'Unable to classify' };
        } catch (error) {
            console.error('❌ Error classifying email:', error);
            return { urgency: 'medium', reason: 'Error in classification' };
        }
    }

    /**
     * Summarize email thread
     */
    async summarizeEmail(emailContent) {
        const prompt = `Summarize this email in 2-3 concise sentences:

${emailContent}

Summary:`;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        } catch (error) {
            console.error('❌ Error summarizing email:', error);
            return 'Unable to generate summary';
        }
    }

    /**
     * Extract action items from email
     */
    async extractActionItems(emailContent) {
        const prompt = `Extract all action items and tasks mentioned in this email.
List them as bullet points.

Email:
${emailContent}

Action Items:`;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        } catch (error) {
            console.error('❌ Error extracting action items:', error);
            return 'No action items found';
        }
    }

    /**
     * Detect email intent
     */
    async detectIntent(emailContent) {
        const prompt = `Analyze this email and determine the sender's primary intent.
Choose from: question, request, complaint, feedback, information, meeting, other

Email:
${emailContent}

Respond with just the intent category and a brief explanation in JSON:
{
  "intent": "category",
  "explanation": "brief explanation"
}`;

        try {
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            const jsonMatch = text.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }

            return { intent: 'other', explanation: 'Unable to detect intent' };
        } catch (error) {
            console.error('❌ Error detecting intent:', error);
            return { intent: 'other', explanation: 'Error in detection' };
        }
    }
}

export default GeminiEmailAI;
