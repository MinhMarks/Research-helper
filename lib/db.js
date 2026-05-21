/**
 * lib/db.js - MongoDB Connection Singleton
 * 
 * Dual-mode: Nếu MONGODB_URI được set => dùng MongoDB Atlas.
 * Nếu không => fallback về JSON files (chế độ development cũ).
 * 
 * Pattern: Singleton - chỉ tạo 1 connection duy nhất cho toàn bộ app.
 */

import { MongoClient } from 'mongodb';
import { join } from 'path';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { promises as fs } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

let _client = null;
let _db = null;

export const isMongoEnabled = () => !!process.env.MONGODB_URI;

/**
 * Lấy MongoDB Database instance (Singleton).
 * Gọi hàm này ở bất kỳ đâu trong server.js để lấy connection.
 */
export async function getDB() {
    if (!isMongoEnabled()) return null;
    if (_db) return _db;

    _client = new MongoClient(process.env.MONGODB_URI);
    await _client.connect();
    
    const dbName = process.env.MONGODB_DB_NAME || 'research_helper';
    _db = _client.db(dbName);
    
    console.log(`[MongoDB] Connected to Atlas: ${dbName}`);
    return _db;
}

/**
 * Đóng connection (gọi khi process exit).
 */
export async function closeDB() {
    if (_client) {
        await _client.close();
        _client = null;
        _db = null;
    }
}

// ============================================================
// JSON FALLBACK HELPERS (dùng khi MONGODB_URI chưa được set)
// ============================================================

async function readJSON(filename) {
    try {
        const data = await fs.readFile(join(DATA_DIR, filename), 'utf8');
        return JSON.parse(data);
    } catch { return {}; }
}

async function writeJSON(filename, data) {
    const filePath = join(DATA_DIR, filename);
    const tempFile = `${filePath}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(data, null, 2));
    await fs.rename(tempFile, filePath);
}

// ---------- Projects ----------
export async function getProjects() {
    if (isMongoEnabled()) {
        const db = await getDB();
        return db.collection('projects').find({}).toArray();
    }
    const data = await readJSON('projects.json');
    return data.research_projects || [];
}

export async function getProjectById(id) {
    if (isMongoEnabled()) {
        const db = await getDB();
        return db.collection('projects').findOne({ id });
    }
    const projects = await getProjects();
    return projects.find(p => p.id === id) || null;
}

export async function saveProject(project) {
    if (isMongoEnabled()) {
        const db = await getDB();
        await db.collection('projects').replaceOne({ id: project.id }, project, { upsert: true });
        return project;
    }
    const data = await readJSON('projects.json');
    const projects = data.research_projects || [];
    const idx = projects.findIndex(p => p.id === project.id);
    if (idx >= 0) projects[idx] = project;
    else projects.push(project);
    await writeJSON('projects.json', { ...data, research_projects: projects });
    return project;
}

export async function deleteProject(id) {
    if (isMongoEnabled()) {
        const db = await getDB();
        await db.collection('projects').deleteOne({ id });
        return;
    }
    const data = await readJSON('projects.json');
    const projects = (data.research_projects || []).filter(p => p.id !== id);
    await writeJSON('projects.json', { ...data, research_projects: projects });
}

// ---------- Logs ----------
export async function getLogs() {
    if (isMongoEnabled()) {
        const db = await getDB();
        return db.collection('logs').find({ deletedAt: { $exists: false } }).toArray();
    }
    const data = await readJSON('logs.json');
    return (data.research_logs || []).filter(l => !l.deletedAt);
}

export async function getLogsByProject(projectId) {
    if (isMongoEnabled()) {
        const db = await getDB();
        return db.collection('logs').find({ projectId, deletedAt: { $exists: false } }).sort({ timestamp: -1 }).toArray();
    }
    const logs = await getLogs();
    return logs.filter(l => l.projectId === projectId);
}

export async function saveLog(log) {
    if (isMongoEnabled()) {
        const db = await getDB();
        await db.collection('logs').replaceOne({ id: log.id }, log, { upsert: true });
        return log;
    }
    const data = await readJSON('logs.json');
    const logs = data.research_logs || [];
    const idx = logs.findIndex(l => l.id === log.id);
    if (idx >= 0) logs[idx] = log;
    else logs.push(log);
    await writeJSON('logs.json', { ...data, research_logs: logs });
    return log;
}

export async function softDeleteLog(id) {
    if (isMongoEnabled()) {
        const db = await getDB();
        await db.collection('logs').updateOne({ id }, { $set: { deletedAt: new Date().toISOString() } });
        return;
    }
    const data = await readJSON('logs.json');
    const logs = data.research_logs || [];
    const idx = logs.findIndex(l => l.id === id);
    if (idx >= 0) logs[idx].deletedAt = new Date().toISOString();
    await writeJSON('logs.json', { ...data, research_logs: logs });
}
