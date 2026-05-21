import { GoogleGenerativeAI } from '@google/generative-ai';
import 'dotenv/config';

async function testKey() {
    const key = process.env.GEMINI_API_KEY;
    console.log('Testing key:', key);
    if (!key) {
        console.error('No key found in environment');
        return;
    }

    try {
        const client = new GoogleGenerativeAI(key);
        // List models
        // Note: SDK might not expose listModels directly easily in verify script without full setup, 
        // lets just try a known working model name like 'gemini-pro' or 'gemini-1.5-flash-latest' to see.
        // Or better, just print the error if generate fails.
        const model = client.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
        const result = await model.generateContent('Hello');
        console.log('Success with gemini-1.5-flash-latest!', result.response.text());
    } catch (e) {
        console.error('Error:', e.message);
    }

    try {
        const client = new GoogleGenerativeAI(key);
        const model = client.getGenerativeModel({ model: "gemini-pro" });
        const result = await model.generateContent('Hello');
        console.log('Success with gemini-pro!', result.response.text());
    } catch (e) {
        console.error('Error gemini-pro:', e.message);
    }
}

testKey();
