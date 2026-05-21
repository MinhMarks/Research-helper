
import 'dotenv/config';

async function listModels() {
    const key = "AIzaSyCizuazQIlHvSACB6DlN5i6ooQddHw1TYA";
    console.log('Using key:', key.substring(0, 10) + '...');

    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
            console.error('Error listing models:', data.error);
            return;
        }

        console.log('Available Models:');
        if (data.models) {
            data.models.forEach(m => {
                if (m.name.includes('gemini')) {
                    console.log(`- ${m.name} (Supported methods: ${m.supportedGenerationMethods})`);
                }
            });
        }
    } catch (error) {
        console.error('Fetch error:', error);
    }
}

listModels();
