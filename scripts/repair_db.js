
import { promises as fs } from 'fs';
import { join } from 'path';

const DB_FILE = 'data/db.json';

async function repairDb() {
    try {
        console.log('Reading db.json...');
        let content = await fs.readFile(DB_FILE, 'utf8');

        // Attempt to parse to see if it works
        try {
            JSON.parse(content);
            console.log('JSON is valid. No repair needed.');
            return;
        } catch (e) {
            console.log('JSON is invalid:', e.message);

            // Try to extract position from error message
            // "Unexpected non-whitespace character after JSON", "Unexpected token o in JSON at position 1"
            // "Unexpected non-whitespace character after JSON at position 8463924"
            const match = e.message.match(/position (\d+)/);
            if (match) {
                const pos = parseInt(match[1]);
                console.log(`Error reports end of JSON at position ${pos}. Truncating...`);

                const trimmed = content.substring(0, pos);
                try {
                    JSON.parse(trimmed);
                    console.log('Repaired successfully by truncating at error position!');
                    await fs.writeFile(DB_FILE, trimmed);
                    console.log('Saved repaired file.');
                    return;
                } catch (e2) {
                    console.error('Truncation failed:', e2.message);
                }
            }
        }

        // Common corruption: two JSON objects concatenated or trailing garbage
        // If "Unexpected non-whitespace character after JSON", it means we have "}{" or "}..."

        // Find the last closing brace '}' that matches the first opening brace '{' ? 
        // Or simpler: find the last '}'

        console.log('Attempting generic repair (finding last matching brace)...');

        // If we have content like {...} garbage, looking for last index of } might work if garbage doesn't have }
        const lastBrace = content.lastIndexOf('}');
        if (lastBrace === -1) {
            console.error('No closing brace found!');
            return;
        }

        const trimmed = content.substring(0, lastBrace + 1);

        try {
            JSON.parse(trimmed);
            console.log('Repaired successfully by trimming!');
            await fs.writeFile(DB_FILE, trimmed);
            console.log('Saved repaired file.');
        } catch (e) {
            console.error('Trimming did not fix it. Trying to find last valid JSON end...');
            // This is harder. If we wrote "research_logs" and then failed, maybe we verify the structure.
            console.error('Manual inspection required.');
        }

    } catch (error) {
        console.error('Error:', error);
    }
}

repairDb();
