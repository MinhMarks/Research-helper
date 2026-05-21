import crypto from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';
import { getEmbeddingPipeline, cosineSimilarity } from './vectorUtils.js';

export const TOOLS = [
    {
        name: "add_log",
        description: "Add a new research log to a project",
        inputSchema: {
            type: "object",
            properties: {
                projectName: {
                    type: "string",
                    description: "Name of the project to add log to (fuzzy match)",
                },
                content: {
                    type: "string",
                    description: "Content of the log",
                },
            },
            required: ["projectName", "content"],
        },
    },
    {
        name: "get_projects_nearing_completion",
        description: "Analyze project status to find projects nearing completion",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "analyze_recent_logs",
        description: "Read recent logs to identify common issues or learning topics",
        inputSchema: { type: "object", properties: {} },
    },
    {
        name: "get_project_details",
        description: "Get metadata and pipeline status of a project. Note: Avoid reading ALL logs if the project is huge. Use search_knowledge_base instead if you only need specific information.",
        inputSchema: {
            type: "object",
            properties: {
                projectName: {
                    type: "string",
                    description: "Name of the project to retrieve (fuzzy match)",
                }
            },
            required: ["projectName"]
        }
    },
    {
        name: "search_knowledge_base",
        description: "Vector search the research database for logs and notes matching a specific semantic query.",
        inputSchema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "The search query (e.g. 'bug fixes in NFST' or 'how did we solve the CORS issue')",
                },
                topK: {
                    type: "number",
                    description: "Number of top results to return (default: 5)"
                }
            },
            required: ["query"]
        }
    },
    {
        name: "extract_lessons_learned",
        description: "Analyze all logs for a specific project and extract key lessons learned, breakthroughs, and persistent issues.",
        inputSchema: {
            type: "object",
            properties: {
                projectName: {
                    type: "string",
                    description: "Name of the project to analyze (fuzzy match)",
                }
            },
            required: ["projectName"]
        }
    },
    {
        name: "evaluate_project_risk",
        description: "Uses a Multi-Agent system (LangGraph) running on the Python Backend to evaluate the Novelty Risk and Feasibility Risk of a research idea based on the Knowledge Graph.",
        inputSchema: {
            type: "object",
            properties: {
                idea: {
                    type: "string",
                    description: "The research idea or project proposal to evaluate."
                }
            },
            required: ["idea"]
        }
    },
    {
        name: "query_knowledge_graph",
        description: "Queries the Python Backend GraphRAG knowledge graph for entities and relationships.",
        inputSchema: {
            type: "object",
            properties: {
                query: {
                    type: "string",
                    description: "Keywords to search in the knowledge graph (e.g., 'Transformer', 'CORS')."
                }
            },
            required: ["query"]
        }
    }
];

export async function handleToolCall(name, args, dataDir, options = {}) {
    // Helper to read specific file
    const readData = async (filename) => {
        try {
            const filePath = join(dataDir, filename);
            const data = await fs.readFile(filePath, 'utf8');
            return JSON.parse(data);
        } catch { return {}; }
    };

    const writeData = async (filename, data) => {
        const filePath = join(dataDir, filename);
        const tempFile = `${filePath}.tmp`;
        await fs.writeFile(tempFile, JSON.stringify(data, null, 2));
        await fs.rename(tempFile, filePath);
    };

    if (name === "add_log") {
        const { projectName, content } = args;

        // Read from separate files
        const projectsFile = await readData('projects.json');
        const logsFile = await readData('logs.json');

        let projects = projectsFile['research_projects'] || [];
        let logs = logsFile['research_logs'] || [];

        const project = projects.find(p => p.name.toLowerCase().includes(projectName.toLowerCase()));
        if (!project) return { isError: true, content: `Error: Project matching '${projectName}' not found.` };

        // #12 Idempotency: generate a key based on content+projectId within the same minute
        const minuteBucket = Math.floor(Date.now() / 60000).toString();
        const idempotencyKey = crypto.createHash('md5')
            .update(project.id + content.trim() + minuteBucket)
            .digest('hex');

        // Check for duplicate within existing logs
        const duplicate = logs.find(l => l.idempotency_key === idempotencyKey);
        if (duplicate) {
            return { content: `Log already exists (idempotent). Skipping duplicate for project '${project.name}'.` };
        }

        const newLog = {
            id: crypto.randomUUID(),
            idempotency_key: idempotencyKey,
            projectId: project.id,
            content: content,
            metrics: null,
            customData: {},
            images: [],
            timestamp: Date.now(),
        };

        logs = [newLog, ...logs];

        // Update Logs File
        logsFile['research_logs'] = logs;
        await writeData('logs.json', logsFile);

        // Update Projects File (lastActivity)
        projects = projects.map(p => p.id === project.id ? { ...p, lastActivity: Date.now() } : p);
        projectsFile['research_projects'] = projects;
        await writeData('projects.json', projectsFile);

        // Kích hoạt GraphRAG tự xây lại đồ thị dưới background
        fetch('http://localhost:8000/api/rebuild_graph', { method: 'POST' }).catch(err => console.error('[Tools] Graph rebuild trigger failed:', err));

        return { content: `Successfully added log to project '${project.name}'.` };
    }

    if (name === "get_projects_nearing_completion") {
        const projectsFile = await readData('projects.json');
        const projects = projectsFile['research_projects'] || [];
        return { content: JSON.stringify(projects.map(p => p.name).join(", ")) };
    }

    if (name === "analyze_recent_logs") {
        const logsFile = await readData('logs.json');
        const logs = logsFile['research_logs'] || [];
        const recent = logs.slice(0, 5).map(l => l.content).join("\n");
        return { content: `Recent logs:\n${recent}` };
    }

    if (name === "get_project_details") {
        const { projectName } = args;
        const projectsFile = await readData('projects.json');

        let projects = projectsFile['research_projects'] || [];
        const project = projects.find(p => p.name.toLowerCase().includes(projectName.toLowerCase()));

        if (!project) return { content: `Error: Project matching '${projectName}' not found.` };

        return { content: JSON.stringify({ project }) };
    }

    if (name === "search_knowledge_base") {
        const { query, topK = 5 } = args;
        const { searchWeights } = options;

        try {
            const body = { query, top_k: topK };
            if (searchWeights && searchWeights.length === 2) {
                body.weight_bm25 = searchWeights[0];
                body.weight_dense = searchWeights[1];
            }

            const response = await fetch('http://localhost:8000/api/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (!response.ok) {
                const err = await response.text();
                return { isError: true, content: `Error searching knowledge base: ${err}` };
            }

            const data = await response.json();
            
            const results = data.results || [];
            if (results.length === 0) {
                return { content: "No relevant documents found." };
            }

            const finalMatches = results.map(r => {
                const ts = r.metadata?.timestamp;
                const dateStr = ts ? new Date(parseInt(ts)).toISOString().split('T')[0] : 'Unknown date';
                return {
                    projectId: r.metadata?.projectId || 'Unknown',
                    title: r.metadata?.title || 'Untitled',
                    date: dateStr,
                    citation: `[Nguồn: Log ngày ${dateStr}, Dự án: ${r.metadata?.projectId || 'Unknown'}]`,
                    content: r.content
                };
            });

            return { content: JSON.stringify(finalMatches) };
        } catch (e) {
            return { isError: true, content: `Error connecting to AI Backend: ${e.message}` };
        }
    }

    if (name === "extract_lessons_learned") {
        const { projectName } = args;
        const projectsFile = await readData('projects.json');
        const logsFile = await readData('logs.json');

        const projects = projectsFile['research_projects'] || [];
        const logs = logsFile['research_logs'] || [];

        const project = projects.find(p => p.name.toLowerCase().includes(projectName.toLowerCase()));
        if (!project) return { isError: true, content: `Error: Project matching '${projectName}' not found.` };

        const projectLogs = logs.filter(l => l.projectId === project.id && !l.deletedAt);
        if (projectLogs.length === 0) return { content: "No logs found for this project to extract lessons from." };

        const compiledLogs = projectLogs.map(l => {
            const date = new Date(l.timestamp).toISOString().split('T')[0];
            const titleSegment = l.title ? `Title: ${l.title}\n` : '';
            return `[${date}] ${titleSegment}${l.content}`;
        }).join("\n\n---\n\n");

        return { content: `Here are all the logs for project '${project.name}'. Analyze them to extract key lessons learned, breakthroughs, and persistent blockers:\n\n${compiledLogs}` };
    }

    if (name === "evaluate_project_risk") {
        try {
            const { idea } = args;
            const res = await fetch('http://localhost:8000/api/evaluate_risk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idea })
            });
            if (!res.ok) throw new Error("Python Backend is down or returned an error.");
            const data = await res.json();
            return { content: `Status: ${data.status}\nIterations: ${data.iterations}\n\nAnalysis:\n${data.analysis}\n\nFeedback:\n${data.feedback}` };
        } catch (e) {
            return { isError: true, content: `Failed to reach Python backend: ${e.message}` };
        }
    }

    if (name === "query_knowledge_graph") {
        try {
            const { query } = args;
            const res = await fetch('http://localhost:8000/api/query_graph', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ query })
            });
            if (!res.ok) throw new Error("Python Backend is down or returned an error.");
            const data = await res.json();
            return { content: `Found ${data.nodes.length} nodes and ${data.edges.length} relationships.\nNodes: ${data.nodes.join(', ')}\nEdges:\n${data.edges.join('\n')}` };
        } catch (e) {
            return { isError: true, content: `Failed to reach Python backend: ${e.message}` };
        }
    }

    throw new Error("Tool not found");
}
