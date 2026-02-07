import https from 'https';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => data += chunk);
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            if (json.error) {
                console.error('API Error:', json.error);
            } else if (json.models) {
                console.log('Available Models:');
                json.models.forEach(m => console.log(`- ${m.name.replace('models/', '')}`));
            } else {
                console.log('No models found/Unexpected response:', json);
            }
        } catch (e) {
            console.error('Parse Error:', e);
            console.log('Raw:', data);
        }
    });
}).on('error', (e) => {
    console.error('Request Error:', e);
});
