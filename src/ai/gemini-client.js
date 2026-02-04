import { GoogleGenerativeAI } from '@google/generative-ai';
import { SYSTEM_PROMPT, getUserPrompt } from './prompt-templates.js';

class GeminiClient {
    constructor(apiKey, modelName) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({
            model: modelName,
            generationConfig: {
                temperature: 0.7,
                topP: 0.95,
                topK: 40,
                maxOutputTokens: 2048,
            }
        });
    }

    async processCommand(userCommand) {
        try {
            const prompt = `${SYSTEM_PROMPT}\n\n${getUserPrompt(userCommand)}`;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            let text = response.text();

            console.log('Raw AI response:', text);

            // Try to extract JSON from the response
            // First, try to remove markdown code blocks if present
            text = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

            // Try to find JSON object in the response
            let jsonMatch = text.match(/\{[\s\S]*\}/);

            if (!jsonMatch) {
                // If no JSON found, try to parse the entire text as JSON
                try {
                    const parsed = JSON.parse(text);
                    return this.validateResponse(parsed);
                } catch (e) {
                    console.error('Failed to parse AI response as JSON:', text);
                    // Return a fallback CHAT response explaining the issue
                    return {
                        mode: 'CHAT',
                        tools: [],
                        message: `I had trouble understanding that command. The supported tools are: file operations, app control (open/close), browser automation, and system info. WhatsApp, email, and SMS are not supported. How can I help you with the available tools?`
                    };
                }
            }

            const parsed = JSON.parse(jsonMatch[0]);
            return this.validateResponse(parsed);

        } catch (error) {
            console.error('Gemini API error:', error);

            // Fallback response
            return {
                mode: 'CHAT',
                tools: [],
                message: `I encountered an error processing your request. Please try rephrasing your command or ask me what I can do.`
            };
        }
    }

    validateResponse(parsed) {
        // Validate response structure
        if (!parsed.mode || !parsed.message) {
            throw new Error('Invalid AI response structure');
        }

        return {
            mode: parsed.mode,
            tools: parsed.tools || [],
            message: parsed.message
        };
    }
}

export default GeminiClient;
