/**
 * scripts/migrate_to_mongo.js
 * 
 * Migration Script: Chuyển toàn bộ data từ JSON files lên MongoDB Atlas.
 * 
 * CÁCH CHẠY:
 *   node scripts/migrate_to_mongo.js
 * 
 * YÊU CẦU:
 *   - MONGODB_URI phải được set trong .env
 *   - data/projects.json và data/logs.json phải tồn tại
 * 
 * AN TOÀN:
 *   - Dùng upsert, nên chạy nhiều lần cũng không bị duplicate data.
 *   - Không xóa JSON files gốc.
 */

import 'dotenv/config';
import { MongoClient } from 'mongodb';
import { promises as fs } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');

async function readJSON(filename) {
    try {
        const raw = await fs.readFile(join(DATA_DIR, filename), 'utf8');
        return JSON.parse(raw);
    } catch (e) {
        console.error(`  [ERROR] Cannot read ${filename}:`, e.message);
        return null;
    }
}

async function migrate() {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error('[ERROR] MONGODB_URI is not set in .env');
        console.error('Please add: MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/');
        process.exit(1);
    }

    const dbName = process.env.MONGODB_DB_NAME || 'research_helper';
    console.log(`\n🚀 Starting migration to MongoDB Atlas: ${dbName}`);
    console.log('━'.repeat(60));

    let client;
    try {
        client = new MongoClient(uri);
        await client.connect();
        console.log('✅ Connected to MongoDB Atlas\n');
        
        const db = client.db(dbName);

        // ---- Migrate Projects ----
        console.log('📁 Migrating Projects...');
        const projectsData = await readJSON('projects.json');
        if (projectsData) {
            const projects = projectsData.research_projects || [];
            const collection = db.collection('projects');
            
            let upserted = 0;
            for (const project of projects) {
                await collection.replaceOne({ id: project.id }, project, { upsert: true });
                upserted++;
            }
            console.log(`   ✅ ${upserted} projects migrated.`);
        } else {
            console.log('   ⚠️  projects.json not found, skipping.');
        }

        // ---- Migrate Logs ----
        console.log('\n📝 Migrating Logs...');
        const logsData = await readJSON('logs.json');
        if (logsData) {
            const logs = logsData.research_logs || [];
            const activeLogs = logs.filter(l => !l.deletedAt);
            const collection = db.collection('logs');

            // Batch upsert for performance
            const BATCH_SIZE = 100;
            let total = 0;
            for (let i = 0; i < activeLogs.length; i += BATCH_SIZE) {
                const batch = activeLogs.slice(i, i + BATCH_SIZE);
                const ops = batch.map(log => ({
                    replaceOne: {
                        filter: { id: log.id },
                        replacement: log,
                        upsert: true
                    }
                }));
                const result = await collection.bulkWrite(ops);
                total += batch.length;
                process.stdout.write(`   Progress: ${total}/${activeLogs.length}\r`);
            }
            console.log(`\n   ✅ ${total} active logs migrated.`);

            // Create indexes for performance
            await collection.createIndex({ projectId: 1 });
            await collection.createIndex({ timestamp: -1 });
            console.log('   ✅ Indexes created on logs collection.');
        } else {
            console.log('   ⚠️  logs.json not found, skipping.');
        }

        // ---- Summary ----
        console.log('\n' + '━'.repeat(60));
        console.log('🎉 Migration COMPLETE!');
        console.log('\nNext steps:');
        console.log('  1. Run python-backend/setup_atlas.py to create Vector Search Index.');
        console.log('  2. Verify data on MongoDB Atlas UI: https://cloud.mongodb.com');
        console.log('  3. Restart the application with Start-Research-Helper.bat');

    } catch (e) {
        console.error('\n❌ Migration FAILED:', e.message);
        process.exit(1);
    } finally {
        if (client) await client.close();
    }
}

migrate();
