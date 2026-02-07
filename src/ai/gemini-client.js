import { GoogleGenerativeAI } from '@google/generative-ai';
import { getSystemPrompt, getUserPrompt } from './prompt-templates.js';
import retryHandler from '../utils/retry-handler.js';
import skillsManager from '../skills/skills-manager.js';

class GeminiClient {
    constructor(apiKey, modelName) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.apiKey = apiKey;
        this.modelName = modelName;
    }

    async sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Enhance prompt with relevant skills
     */
    enhancePromptWithSkills(userMessage) {
        // Find relevant skills
        const relevantSkills = skillsManager.findRelevantSkills(userMessage, 2);

        if (relevantSkills.length === 0) {
            return null; // No skills enhancement needed
        }

        // Build skills context
        let skillsContext = '\n\n## 📚 SPECIALIZED KNOWLEDGE\n\n';
        skillsContext += 'You have access to the following specialized skills to help with this task:\n\n';

        relevantSkills.forEach((skill, index) => {
            skillsContext += `### Skill ${index + 1}: ${skill.metadata.name}\n`;
            skillsContext += `**Triggers**: ${skill.metadata.triggers.join(', ')}\n\n`;
            skillsContext += skill.content;
            skillsContext += '\n\n---\n\n';
        });

        skillsContext += '**IMPORTANT**: Use the guidance and best practices from these skills to accomplish the user\'s task more effectively.\n';

        return {
            skillsContext,
            skillsUsed: relevantSkills.map(s => s.metadata.name)
        };
    }

    /**
     * Process command with optional image (Vision capabilities)
     * @param {string} userCommand 
     * @param {string} [imageBase64] - Optional base64 image data
     */
    async processCommand(userCommand, imageBase64 = null, systemPromptOverride = null) {
        const result = await retryHandler.executeWithRetry(
            async () => {
                // Check for skills enhancement
                const skillsEnhancement = this.enhancePromptWithSkills(userCommand);

                let enhancedUserCommand = userCommand;
                let skillsUsed = [];

                if (skillsEnhancement) {
                    enhancedUserCommand = userCommand + skillsEnhancement.skillsContext;
                    // Add instruction to prefer native tools if available
                    enhancedUserCommand += '\n\n[SYSTEM NOTE]: If a Native Tool (like executePowerShell, readFile, etc.) can perform the task directly, PREFER IT over the Skills methods above. Skills are secondary options.';
                    skillsUsed = skillsEnhancement.skillsUsed;
                    console.log(`🎯 Using skills: ${skillsUsed.join(', ')}`);
                }

                const systemPrompt = systemPromptOverride || await getSystemPrompt();
                const model = this.genAI.getGenerativeModel({
                    model: this.modelName,
                    generationConfig: {
                        temperature: 0.1,
                        maxOutputTokens: 2048,
                        responseMimeType: "application/json"
                    }
                });

                // Construct prompts
                const textPrompt = systemPrompt + "\n\n" + getUserPrompt(enhancedUserCommand);

                let promptParts = [textPrompt];

                // If image provided, add it to prompt
                if (imageBase64) {
                    console.log('📸 Attaching screenshot to Gemini prompt...');
                    promptParts.push({
                        inlineData: {
                            mimeType: "image/png",
                            data: imageBase64
                        }
                    });
                }

                const result = await model.generateContent(promptParts);
                const response = await result.response;
                let text = response.text();

                console.log('AI Response:', text);

                try {
                    return JSON.parse(text);
                } catch (e) {
                    const jsonMatch = text.match(/\{[\s\S]*\}/);
                    if (jsonMatch) return JSON.parse(jsonMatch[0]);
                    throw e;
                }
            },
            'Gemini API'
        );

        if (result.success) {
            return result.data;
        } else {
            // Return user-friendly error as CHAT mode response
            return {
                mode: 'CHAT',
                message: result.message
            };
        }
    }
}
export default GeminiClient;
