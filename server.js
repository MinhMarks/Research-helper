import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { promises as fs } from 'fs';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { MongoClient } from 'mongodb';
import { TOOLS, handleToolCall } from './tools.js';
import { syncVectors } from './vectorUtils.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = 3001;
const DATA_DIR = join(__dirname, 'data');
const DB_FILE = join(DATA_DIR, 'db.json');
const VECTORS_FILE = join(DATA_DIR, 'vectors.json');

// Ensure data dir and vectors file exists
fs.mkdir(DATA_DIR, { recursive: true }).then(async () => {
    try { await fs.access(VECTORS_FILE); }
    catch { await fs.writeFile(VECTORS_FILE, JSON.stringify({}, null, 2)); }
}).catch(console.error);

// Vector Embeddings moved to vectorUtils.js

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Serve static files from dist
// Serve static files from dist
app.use(express.static(join(__dirname, 'dist')));

// --- MongoDB Chat History API ---
const mongoUri = process.env.MONGODB_URI;
let db = null;
if (mongoUri) {
    MongoClient.connect(mongoUri)
        .then(client => {
            db = client.db('research_helper');
            console.log('[MongoDB] Connected to Atlas for Chat History');
        })
        .catch(err => console.error('[MongoDB] Connection error:', err));
}

app.get('/api/chat_sessions', async (req, res) => {
    if (!db) return res.json([]);
    try {
        const sessions = await db.collection('chat_history').find({}).sort({ updatedAt: -1 }).toArray();
        res.json(sessions.map(s => ({ id: s.id, title: s.title, messages: s.messages, updatedAt: s.updatedAt })));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.post('/api/chat_sessions', async (req, res) => {
    if (!db) return res.json({ success: false, reason: 'No MongoDB URI' });
    try {
        const { id, title, messages, updatedAt } = req.body;
        await db.collection('chat_history').updateOne(
            { id: id },
            { $set: { id, title, messages, updatedAt } },
            { upsert: true }
        );
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.delete('/api/chat_sessions/:id', async (req, res) => {
    if (!db) return res.json({ success: false });
    try {
        await db.collection('chat_history').deleteOne({ id: req.params.id });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// --- Backup & Restore API ---


// --- Proxy API (Bypass CORS) ---
app.get('/api/arxiv', async (req, res) => {
    try {
        const { id } = req.query;
        if (!id) return res.status(400).json({ error: 'Missing ArXiv ID' });
        const response = await fetch(`https://export.arxiv.org/api/query?id_list=${id}`);
        if (!response.ok) throw new Error('Failed to fetch from ArXiv');
        const text = await response.text();
        res.send(text);
    } catch (e) {
        console.error('ArXiv Proxy Error:', e);
        res.status(500).json({ error: e.message });
    }
});
// --- Summarization Proxy ---
app.post('/api/summarize_project', async (req, res) => {
    try {
        const response = await fetch('http://localhost:8000/api/summarize_project', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req.body)
        });
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/summarize_project/:projectId', async (req, res) => {
    try {
        const response = await fetch(`http://localhost:8000/api/summarize_project/${req.params.projectId}`);
        const data = await response.json();
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// --- Rate Limiting (In-Memory) ---
const rateLimitMap = new Map();
function rateLimiter(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();
    const windowMs = 60 * 1000; // 1 phút
    const maxReqs = 30; // Tối đa 30 requests / 1 phút

    if (!rateLimitMap.has(ip)) {
        rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
        return next();
    }

    const info = rateLimitMap.get(ip);
    if (now > info.resetTime) {
        info.count = 1;
        info.resetTime = now + windowMs;
        return next();
    }

    info.count++;
    if (info.count > maxReqs) {
        return res.status(429).json({ error: 'Quá nhiều request, vui lòng thử lại sau 1 phút.' });
    }
    next();
}

app.use('/api/', rateLimiter);

// --- Chat API ---
app.post('/api/chat', async (req, res) => {
    try {
        const { message, history, model, searchWeights } = req.body;
        const envKey = process.env.GEMINI_API_KEY;
        const headerKey = req.headers['x-api-key'];

        console.log('[DEBUG] Env Key loaded:', envKey ? 'Yes' : 'No', envKey ? `(${envKey.substring(0, 8)}...)` : '');
        console.log('[DEBUG] Header Key received:', headerKey ? `"${headerKey}"` : 'undefined');

        // If headerKey is explicitly provided by the frontend and is not empty, use it.
        // Otherwise, fall back to the env var.
        let apiKey = envKey;
        if (headerKey && headerKey.trim() !== '') {
            apiKey = headerKey.trim();
            console.log('[DEBUG] Using User-Provided API Key from Header');
        } else {
            console.log('[DEBUG] Using Default .env API Key');
        }

        if (!apiKey) {
            console.log('[DEBUG] No API Key resolved.');
            return res.status(401).json({ error: 'API Key missing' });
        }

        console.log('[DEBUG] Final API Key used:', apiKey.substring(0, 8) + '...');

        const client = new GoogleGenerativeAI(apiKey);

        // Transform TOOLS to match Gemini expected format (inputSchema -> parameters)
        const geminiTools = TOOLS.map(tool => ({
            name: tool.name,
            description: tool.description,
            parameters: tool.inputSchema
        }));

        const chatModel = model || "gemini-2.0-flash";
        console.log('[DEBUG] Calling Gemini Model:', chatModel);

        const aiModel = client.getGenerativeModel({
            model: chatModel,
            tools: [{ functionDeclarations: geminiTools }],
            systemInstruction: {
                parts: [{
                    text: `You are a professional Research Assistant for an AI researcher.
You have access to their research logs, projects, and a knowledge graph.

CRITICAL RULES:
1. ALWAYS search the knowledge base using your tools BEFORE answering from general knowledge.
2. ALWAYS cite your sources when using retrieved information. Use this exact format at the end of every relevant statement:
   [Nguồn: Log ngày YYYY-MM-DD, Dự án: <project_name>]
   or for graph data:
   [KGraph: <entity> → <relationship> → <entity>]
3. If multiple logs support an answer, cite each one.
4. If you cannot find relevant information in the knowledge base, say so explicitly and then answer from general knowledge.
5. Be concise, analytical, and use bullet points for complex answers.

Current date: ${new Date().toISOString().split('T')[0]}`
                }]
            }
        });

        const MAX_HISTORY = 20;
        const recentHistory = (history || []).slice(-MAX_HISTORY);

        const chat = aiModel.startChat({
            history: recentHistory,
        });

        const resultStream = await chat.sendMessageStream(message);
        let hasTools = false;
        let toolsToCall = [];

        for await (const chunk of resultStream.stream) {
            const call = chunk.functionCalls();
            if (call && call.length > 0) {
                hasTools = true;
                toolsToCall = call;
                break; // Stop streaming to handle tools
            } else {
                if (!res.headersSent) {
                    res.setHeader('Content-Type', 'text/event-stream');
                    res.setHeader('Cache-Control', 'no-cache');
                    res.setHeader('Connection', 'keep-alive');
                }
                res.write(`data: ${JSON.stringify({ text: chunk.text() })}\n\n`);
            }
        }

        if (hasTools) {
            // Run tools in parallel to reduce latency
            const apiRes = await Promise.all(toolsToCall.map(async (c) => {
                const toolResult = await handleToolCall(c.name, c.args, DATA_DIR, { searchWeights });
                return {
                    functionResponse: {
                        name: c.name,
                        response: { name: c.name, content: toolResult.content }
                    }
                };
            }));
            
            const finalResultStream = await chat.sendMessageStream(apiRes);
            if (!res.headersSent) {
                res.setHeader('Content-Type', 'text/event-stream');
                res.setHeader('Cache-Control', 'no-cache');
                res.setHeader('Connection', 'keep-alive');
            }
            for await (const chunk of finalResultStream.stream) {
                res.write(`data: ${JSON.stringify({ text: chunk.text() })}\n\n`);
            }
        }
        res.write('data: [DONE]\n\n');
        res.end();

    } catch (error) {
        console.error('Chat Error:', error);
        if (!res.headersSent) {
            res.status(500).json({ error: error.message });
        } else {
            res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
            res.write('data: [DONE]\n\n');
            res.end();
        }
    }
});
// ----------------

// --- Storage API ---

// --- Storage API (Multi-file) ---
const FILE_MAPPING = {
    'research_projects': 'projects.json',
    'research_logs': 'logs.json',
    'research_stats': 'stats.json',
    'research_progress_items': 'stats.json',
    'research_cheatsheet': 'global.json',
    'research_global_notes': 'global.json',
    'research_achievements': 'global.json'
};

const DEFAULT_FILE = 'misc.json';

function getFilePath(key) {
    const filename = FILE_MAPPING[key] || DEFAULT_FILE;
    return join(DATA_DIR, filename);
}

// Helper: Read a specific JSON file
async function readJsonFile(filePath) {
    try {
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        if (error.code === 'ENOENT') return {};
        throw error;
    }
}

// Helper: Write to a specific JSON file (atomic)
async function writeJsonFile(filePath, data) {
    const tempFile = `${filePath}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(data, null, 2));
    await fs.rename(tempFile, filePath);
}

// Migration: Split db.json if it exists
async function migrateDb() {
    try {
        await fs.access(DB_FILE); // Check if db.json exists
        console.log('[Migration] Found legacy db.json, splitting data...');

        const bigDb = await readJsonFile(DB_FILE);

        // Distribute keys to new files
        const fileCache = {};

        for (const [key, value] of Object.entries(bigDb)) {
            const file = getFilePath(key);
            if (!fileCache[file]) fileCache[file] = {};
            fileCache[file][key] = value;
        }

        // Write new files
        for (const [file, content] of Object.entries(fileCache)) {
            // Merge with existing content if any (safety)
            const existing = await readJsonFile(file);
            await writeJsonFile(file, { ...existing, ...content });
            console.log(`[Migration] Wrote ${Object.keys(content).length} keys to ${file}`);
        }

        // Rename legacy file using fs.rename instead of fs.promises.rename specific
        await fs.rename(DB_FILE, `${DB_FILE}.migrated-${Date.now()}`);
        console.log('[Migration] Complete. Legacy db.json renamed.');

    } catch (e) {
        if (e.code !== 'ENOENT') console.error('[Migration] Error:', e);
    }
}

// Run migration on start
migrateDb();

// Mutex (simplified for file-level granularity could be better, but global lock is safer for now)
class Mutex {
    constructor() { this._queue = []; this._locked = false; }
    lock() { return new Promise(resolve => { if (this._locked) this._queue.push(resolve); else { this._locked = true; resolve(); } }); }
    release() { if (this._queue.length > 0) this._queue.shift()(); else this._locked = false; }
}
const globalLock = new Mutex(); // Locking globally to be safe

app.get('/api/storage/:key', async (req, res) => {
    await globalLock.lock();
    try {
        const filePath = getFilePath(req.params.key);
        const data = await readJsonFile(filePath);
        const value = data[req.params.key];
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.json({ value: value !== undefined ? value : null });
    } catch (error) {
        console.error('Storage Read Error:', error);
        res.status(500).json({ error: 'Failed to read storage' });
    } finally {
        globalLock.release();
    }
});

app.post('/api/storage/:key', async (req, res) => {
    await globalLock.lock();
    try {
        const filePath = getFilePath(req.params.key);
        const key = req.params.key;
        const bodySize = JSON.stringify(req.body).length;

        // Use path.basename safely since we imported it (or just string manipulation to avoid missing import)
        const fileName = filePath.split(/[\\/]/).pop();
        console.log(`[Storage] Writing ${key} to ${fileName}, size: ${(bodySize / 1024 / 1024).toFixed(2)} MB`);

        const data = await readJsonFile(filePath);
        data[key] = req.body.value;
        await writeJsonFile(filePath, data);

        // Async kick-off RAG Vector Sync for logs
        if (key === 'research_logs') {
            // Fire and forget
            syncVectors(req.body.value, VECTORS_FILE).catch(console.error);
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Storage Write Error:', error);
        res.status(500).json({ error: 'Failed to write storage' });
    } finally {
        globalLock.release();
    }
});

// --- Backup & Restore (Aggregated) ---
app.get('/api/backup', async (req, res) => {
    await globalLock.lock();
    try {
        const combinedData = {};
        // Get all unique target files
        const uniqueFiles = new Set([...Object.values(FILE_MAPPING), DEFAULT_FILE]);

        for (const filename of uniqueFiles) {
            const filePath = join(DATA_DIR, filename);
            const fileData = await readJsonFile(filePath);
            Object.assign(combinedData, fileData);
        }

        res.setHeader('Content-Disposition', 'attachment; filename="research_helper_backup.json"');
        res.setHeader('Content-Type', 'application/json');
        res.send(JSON.stringify(combinedData, null, 2));
    } catch (error) {
        console.error('Backup error:', error);
        res.status(500).json({ error: 'Failed to create backup' });
    } finally {
        globalLock.release();
    }
});

app.post('/api/restore', async (req, res) => {
    await globalLock.lock();
    try {
        const backupData = req.body;
        if (!backupData || typeof backupData !== 'object') {
            return res.status(400).json({ error: 'Invalid backup data' });
        }

        // Safety Backup: Zip or just copy current files? 
        // For simplicity, we won't do a full safety backup of multiple files right now, 
        // relying on the user's downloaded backup.

        // Distribute data to files
        const fileCache = {};

        for (const [key, value] of Object.entries(backupData)) {
            const filename = FILE_MAPPING[key] || DEFAULT_FILE;
            if (!fileCache[filename]) fileCache[filename] = {};
            fileCache[filename][key] = value;
        }

        // Write files
        for (const [filename, content] of Object.entries(fileCache)) {
            const filePath = join(DATA_DIR, filename);
            await writeJsonFile(filePath, content);
        }

        res.json({ success: true, message: 'Database restored successfully' });
    } catch (error) {
        console.error('Restore error:', error);
        res.status(500).json({ error: 'Failed to restore database' });
    } finally {
        globalLock.release();
    }
});

// API Shutdown
app.post('/api/shutdown', (req, res) => {
    console.log('Shutdown requested from UI');
    res.json({ message: 'Shutting down...' });
    setTimeout(() => {
        process.exit(0);
    }, 500); // Give time to respond
});

// Fallback to index.html for SPA routing
app.get(/.*/, (req, res) => {
    res.sendFile(join(__dirname, 'dist', 'index.html'));
});

app.listen(port, () => {
    console.log(`Research Helper running at http://localhost:${port}`);
});
