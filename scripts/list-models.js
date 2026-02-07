import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    try {
        // There isn't a direct listModels method in the high-level SDK helper sometimes,
        // but we can try the model directly or use the fallback.
        // Actually, the SDK doesn't expose listModels in the main class in all versions.
        // Let's try to just use a simple fetch to the API endpoint if SDK fails, 
        // but let's try the SDK method first if it exists or just test a known valid model like 'gemini-pro'.

        // Better approach: Test specific common models
        const models = [
            'gemini-1.5-flash',
            'gemini-1.5-flash-001',
            'gemini-1.5-flash-latest',
            'gemini-1.5-pro',
            'gemini-1.5-pro-001',
            'gemini-1.0-pro',
            'gemini-pro'
        ];

        console.log('Testing models...');

        for (const modelName of models) {
            process.stdout.write(`Testing ${modelName}... `);
            try {
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent('Hello');
                const response = await result.response;
                console.log(`✅ OK`);
            } catch (error) {
                console.log(`❌ Failed (${error.status || error.message})`);
            }
        }

    } catch (error) {
        console.error('Error:', error);
    }
}

listModels();
