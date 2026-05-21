import { promises as fs } from 'fs';
import { pipeline, env } from '@xenova/transformers';
import { join } from 'path';

// Configure transformers to run locally
env.localModelPath = './models';
env.allowRemoteModels = true; // Allow downloading on first run

let embeddingPipeline = null;

export async function getEmbeddingPipeline() {
    if (!embeddingPipeline) {
        console.log('[RAG] Initializing Embedding Model (Xenova)...');
        // Lazy initialize the pipeline
        embeddingPipeline = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
            quantized: true,
        });
        console.log('[RAG] Embedding Model ready.');
    }
    return embeddingPipeline;
}

export function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0.0, normA = 0.0, normB = 0.0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function syncVectors(logsArray, vectorsFile) {
    if (!Array.isArray(logsArray)) return;
    try {
        const extractor = await getEmbeddingPipeline();
        let vectorsConfig = {};
        try { vectorsConfig = JSON.parse(await fs.readFile(vectorsFile, 'utf8')); }
        catch (e) { vectorsConfig = {}; }

        let updated = false;
        for (const log of logsArray) {
            const logContentHash = Buffer.from(log.content || '').toString('base64');
            if (!vectorsConfig[log.id] || vectorsConfig[log.id].hash !== logContentHash) {
                const textToEmbed = `Project: ${log.projectId}\nContent: ${log.content}`;
                const output = await extractor(textToEmbed, { pooling: 'mean', normalize: true });
                vectorsConfig[log.id] = { id: log.id, projectId: log.projectId, hash: logContentHash, vector: Array.from(output.data) };
                updated = true;
                console.log(`[RAG] Generated new embedding for log ${log.id}`);
            }
        }
        if (updated) {
            const tempFile = `${vectorsFile}.tmp`;
            await fs.writeFile(tempFile, JSON.stringify(vectorsConfig, null, 2));
            await fs.rename(tempFile, vectorsFile);
            console.log('[RAG] Vectors synced to disk.');
        }
    } catch (e) {
        console.error('[RAG] Error syncing vectors:', e);
    }
}
