```
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
    CallToolRequestSchema,
    ListResourcesRequestSchema,
    ListToolsRequestSchema,
    ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { promises as fs } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { TOOLS, handleToolCall } from "./tools.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DATA_DIR = join(__dirname, "data");

// Helper to read specific JSON file
async function readData(filename) {
    try {
        const filePath = join(DATA_DIR, filename);
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return {};
    }
}

const server = new Server(
    {
        name: "research-helper-mcp",
        version: "1.0.0",
    },
    {
        capabilities: {
            resources: {},
            tools: {},
        },
    }
);

// Resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
    return {
        resources: [
            {
                uri: "research://logs/all",
                name: "All Research Logs",
                mimeType: "application/json",
                description: "A complete list of all research logs from all projects",
            },
            {
                uri: "research://projects/all",
                name: "All Research Projects",
                mimeType: "application/json",
                description: "A complete list of all research projects and their metadata",
            }
        ],
    };
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
    if (request.params.uri === "research://logs/all") {
        const logsFile = await readData('logs.json');
        const logs = logsFile['research_logs'] || [];
        return {
            contents: [
                {
                    uri: "research://logs/all",
                    mimeType: "application/json",
                    text: JSON.stringify(logs, null, 2),
                },
            ],
        };
    }
    if (request.params.uri === "research://projects/all") {
        const projectsFile = await readData('projects.json');
        const projects = projectsFile['research_projects'] || [];
        return {
            contents: [
                {
                    uri: "research://projects/all",
                    mimeType: "application/json",
                    text: JSON.stringify(projects, null, 2),
                },
            ],
        };
    }
    throw new Error("Resource not found");
});

// Tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools: TOOLS };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const result = await handleToolCall(request.params.name, request.params.arguments, DATA_DIR);
    if (result.isError) {
        return {
            content: [{ type: "text", text: result.content }],
            isError: true,
        };
    }
    return {
        content: [{ type: "text", text: result.content }],
    };
});

async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

run().catch(console.error);
```
