import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs/promises';
import path from 'path';

let geminiClient = null;

export async function analyzeScreenshot({ filename }) {
    try {
        if (!geminiClient) {
            const apiKey = process.env.GEMINI_API_KEY;
            const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
            geminiClient = new GoogleGenerativeAI(apiKey).getGenerativeModel({
                model: modelName
            });
        }

        // Read screenshot file
        const screenshotPath = path.resolve(filename);
        const imageData = await fs.readFile(screenshotPath);
        const base64Image = imageData.toString('base64');

        // Analyze with Gemini Vision
        const result = await geminiClient.generateContent([
            {
                inlineData: {
                    mimeType: 'image/png',
                    data: base64Image
                }
            },
            { text: 'Describe what you see in this screenshot in detail. Include any text, UI elements, and notable content.' }
        ]);

        const response = await result.response;
        const description = response.text();

        return {
            success: true,
            message: `Screenshot Analysis:\n${description}`
        };
    } catch (error) {
        return {
            success: false,
            message: `Vision Error: ${error.message}`
        };
    }
}

export async function analyzeImage({ filepath, question }) {
    try {
        if (!geminiClient) {
            const apiKey = process.env.GEMINI_API_KEY;
            const modelName = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
            geminiClient = new GoogleGenerativeAI(apiKey).getGenerativeModel({
                model: modelName
            });
        }

        // Read image file
        const imagePath = path.resolve(filepath);
        const imageData = await fs.readFile(imagePath);
        const base64Image = imageData.toString('base64');

        // Detect mime type from extension
        const ext = path.extname(filepath).toLowerCase();
        const mimeTypes = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.webp': 'image/webp',
            '.gif': 'image/gif'
        };
        const mimeType = mimeTypes[ext] || 'image/png';

        const prompt = question || 'Describe this image in detail.';

        // Analyze with Gemini Vision
        const result = await geminiClient.generateContent([
            {
                inlineData: {
                    mimeType,
                    data: base64Image
                }
            },
            { text: prompt }
        ]);

        const response = await result.response;
        const answer = response.text();

        return {
            success: true,
            message: answer
        };
    } catch (error) {
        return {
            success: false,
            message: `Vision Error: ${error.message}`
        };
    }
}
