import { useAsyncStorage } from '../hooks/useAsyncStorage';

export function useProjects() {
    const [projects, setProjects, loadingProjects] = useAsyncStorage('research_projects', []);
    const [logs, setLogs, loadingLogs] = useAsyncStorage('research_logs', []);
    const [globalCheatsheet, setGlobalCheatsheet, loadingCS] = useAsyncStorage('research_cheatsheet', []);
    const [globalNotes, setGlobalNotes, loadingNotes] = useAsyncStorage('research_global_notes', []);
    const [achievements, setAchievements, loadingAchievements] = useAsyncStorage('research_achievements', []);

    const isLoading = loadingProjects || loadingLogs || loadingCS || loadingNotes || loadingAchievements;

    const addProject = (name, description) => {
        const newProject = {
            id: crypto.randomUUID(),
            name,
            description,
            createdAt: Date.now(),
            lastActivity: Date.now(),
            stage: 'Literature Review',
            targetVenue: '',
            deadline: null,
            overleafLink: '',
            githubLink: '',
            objectives: {
                problemStatement: '',
                researchQuestions: [], // { id, text }
                hypotheses: [] // { id, text }
            },
            pipeline: {
                // Initialize the 9 stages with default states
                stage1: { status: 'pending', updated_at: null },
                stage2: { status: 'pending', updated_at: null },
                stage3: { status: 'pending', updated_at: null },
                stage4: { status: 'pending', updated_at: null },
                stage5: { status: 'pending', updated_at: null },
                stage6: { status: 'pending', updated_at: null },
                stage7: { status: 'pending', updated_at: null },
                stage8: { status: 'pending', updated_at: null },
                stage9: { status: 'pending', updated_at: null },
            },
            resources: [],
            schema: [], // Array of { id, name, type }
            templates: [], // Array of { id, name, content }
            todos: [],     // Array of { id, text, done }
            ideas: [],      // Array of { id, text }
            cheatsheet: [] // Keeping for backward compatibility or project-specific snippets
        };
        setProjects(prev => [newProject, ...prev]);
        return newProject;
    };

    const updateProjectSchema = (projectId, newSchema) => {
        setProjects(prev => prev.map(p =>
            p.id === projectId ? { ...p, schema: newSchema } : p
        ));
    };

    const updateProjectMeta = (projectId, updates) => {
        setProjects(prev => prev.map(p =>
            p.id === projectId ? { ...p, ...updates, lastActivity: Date.now() } : p
        ));
    };

    const deleteProject = (id) => {
        setProjects(prev => prev.filter(p => p.id !== id));
        // optionally cleanup logs
        setLogs(prev => prev.filter(l => l.projectId !== id));
    };

    const addResource = (projectId, name, link) => {
        setProjects(prev => prev.map(p =>
            p.id === projectId
                ? { ...p, resources: [...(p.resources || []), { id: crypto.randomUUID(), name, link }] }
                : p
        ));
    };

    const deleteResource = (projectId, resourceId) => {
        setProjects(prev => prev.map(p =>
            p.id === projectId
                ? {
                    ...p,
                    resources: (p.resources || []).map(r => r.id === resourceId ? { ...r, deletedAt: Date.now() } : r)
                }
                : p
        ));
    };

    // --- Productivity Features ---

    const addTemplate = (projectId, name, content) => {
        setProjects(prev => prev.map(p =>
            p.id === projectId
                ? { ...p, templates: [...(p.templates || []), { id: crypto.randomUUID(), name, content }] }
                : p
        ));
    };

    const deleteTemplate = (projectId, templateId) => {
        setProjects(prev => prev.map(p =>
            p.id === projectId
                ? {
                    ...p,
                    templates: (p.templates || []).map(t => t.id === templateId ? { ...t, deletedAt: Date.now() } : t)
                }
                : p
        ));
    };

    // Generic item management for Todos and Ideas
    const manageList = (projectId, listName, action, itemData) => {
        setProjects(prev => prev.map(p => {
            if (p.id !== projectId) return p;
            const list = p[listName] || [];

            if (action === 'add') {
                return { ...p, [listName]: [...list, { id: crypto.randomUUID(), ...itemData }] };
            }
            if (action === 'delete') {
                return {
                    ...p,
                    [listName]: list.map(i => i.id === itemData.id ? { ...i, deletedAt: Date.now() } : i)
                };
            }
            if (action === 'update') {
                return { ...p, [listName]: list.map(i => i.id === itemData.id ? { ...i, ...itemData.updates } : i) };
            }
            return p;
        }));
    };

    const manageGlobalCheatsheet = (action, itemData) => {
        if (action === 'add') {
            setGlobalCheatsheet(prev => [...prev, { id: crypto.randomUUID(), ...itemData }]);
        }
        if (action === 'delete') {
            setGlobalCheatsheet(prev => prev.filter(i => i.id !== itemData.id));
        }
    };

    const manageGlobalNotes = (action, itemData) => {
        if (action === 'add') {
            setGlobalNotes(prev => [{
                id: crypto.randomUUID(),
                timestamp: Date.now(),
                title: itemData.title, // Add title
                content: itemData.content
            }, ...prev]);
        }
        if (action === 'delete') {
            setGlobalNotes(prev => prev.filter(i => i.id !== itemData.id));
        }
        if (action === 'update') {
            setGlobalNotes(prev => prev.map(i => i.id === itemData.id ? { ...i, ...itemData } : i));
        }
    };

    const manageAchievements = (action, itemData) => {
        if (action === 'add') {
            setAchievements(prev => [{
                id: crypto.randomUUID(),
                timestamp: Date.now(), // Creation time
                title: itemData.title,
                type: itemData.type, // 'Paper', 'Award', 'Milestone', etc.
                date: itemData.date, // User specified date
                description: itemData.description,
                url: itemData.url
            }, ...prev]);
        }
        if (action === 'delete') {
            setAchievements(prev => prev.filter(i => i.id !== itemData.id));
        }
        if (action === 'update') {
            setAchievements(prev => prev.map(i => i.id === itemData.id ? { ...i, ...itemData } : i));
        }
    };

    /* Modified: Log with title, customData and images */
    const addLog = (projectId, title, content, metrics = null, images = [], customData = {}) => {
        const newLog = {
            id: crypto.randomUUID(),
            projectId,
            title, // NEW FIELD
            content,
            metrics, // Kept for backward compatibility
            customData, // New dynamic fields
            images,
            timestamp: Date.now(),
        };
        setLogs(prev => [newLog, ...prev]);
        setProjects(prev => prev.map(p =>
            p.id === projectId ? { ...p, lastActivity: Date.now() } : p
        ));
        return newLog;
    };

    const deleteLog = (logId) => {
        setLogs(prev => prev.map(l => l.id === logId ? { ...l, deletedAt: Date.now() } : l));
    };

    const updateLog = (logId, title, content, metrics, images, customData) => {
        setLogs(prev => prev.map(l =>
            l.id === logId
                ? { ...l, title, content, metrics, images, customData }
                : l
        ));
    };

    // --- Restore ---

    const restoreLog = (logId) => {
        setLogs(prev => prev.map(l => l.id === logId ? { ...l, deletedAt: undefined } : l));
    };

    const restoreProjectItem = (projectId, listName, itemId) => {
        setProjects(prev => prev.map(p => {
            if (p.id !== projectId) return p;
            const list = p[listName] || [];
            return {
                ...p,
                [listName]: list.map(i => i.id === itemId ? { ...i, deletedAt: undefined } : i)
            };
        }));
    };

    const emptyRecycleBin = (projectId) => {
        // PERMANENT DELETE
        // 1. Logs
        setLogs(prev => prev.filter(l => !(l.projectId === projectId && l.deletedAt)));

        // 2. Project Items
        setProjects(prev => prev.map(p => {
            if (p.id !== projectId) return p;
            return {
                ...p,
                resources: (p.resources || []).filter(i => !i.deletedAt),
                templates: (p.templates || []).filter(i => !i.deletedAt),
                todos: (p.todos || []).filter(i => !i.deletedAt),
                ideas: (p.ideas || []).filter(i => !i.deletedAt),
                cheatsheet: (p.cheatsheet || []).filter(i => !i.deletedAt)
            };
        }));
    };

    const getProjectLogs = (projectId) => {
        return logs
            .filter(l => l.projectId === projectId && !l.deletedAt)
            .sort((a, b) => b.timestamp - a.timestamp);
    };

    return {
        projects,
        logs,
        addProject,
        deleteProject,
        addResource,
        deleteResource,
        addLog,
        deleteLog,
        updateLog,
        getProjectLogs,
        addTemplate,
        deleteTemplate,
        manageList,
        restoreLog,
        restoreProjectItem,
        emptyRecycleBin,
        globalCheatsheet,
        manageGlobalCheatsheet,
        globalNotes,
        manageGlobalNotes,
        achievements,
        manageAchievements,
        isLoading,
        updateProjectSchema,
        updateProjectMeta
    };
}

