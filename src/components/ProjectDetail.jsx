import { useState } from 'react';
import { ProjectObjectives } from './ProjectObjectives';
import { ProjectPipeline } from './ProjectPipeline';
import { ProjectKanban } from './ProjectKanban';
import { ProjectResults } from './ProjectResults';
import { ProjectReferences } from './ProjectReferences';
import { ProjectTimeline } from './ProjectTimeline';
import ReactMarkdown from 'react-markdown';

export function ProjectDetail({
    project, logs, onBack,
    onUpdateProjectMeta, onManageList, onUpdateProjectSchema,
    onAddLog, onUpdateLog, onDeleteLog,
    onAddResource, onDeleteResource
}) {
    const [activeTab, setActiveTab] = useState('objectives');
    const [isEditingMeta, setIsEditingMeta] = useState(false);
    const [isAddingResource, setIsAddingResource] = useState(false);
    const [resourceForm, setResourceForm] = useState({ name: '', link: '' });
    const [aiSummary, setAiSummary] = useState(null);
    const [isSummarizing, setIsSummarizing] = useState(false);

    const handleGenerateSummary = async () => {
        setIsSummarizing(true);
        setAiSummary(null);
        try {
            const res = await fetch('/api/summarize_project', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ project_id: project.id, project_name: project.name })
            });
            const data = await res.json();
            setAiSummary(data.summary || 'No summary generated.');
        } catch (e) {
            setAiSummary(`❌ Error: ${e.message}`);
        } finally {
            setIsSummarizing(false);
        }
    };

    // Meta Form State
    const [metaForm, setMetaForm] = useState({
        name: project.name || '',
        description: project.description || '',
        stage: project.stage || 'Literature Review',
        targetVenue: project.targetVenue || '',
        deadline: project.deadline ? new Date(project.deadline).toISOString().split('T')[0] : '',
        overleafLink: project.overleafLink || '',
        githubLink: project.githubLink || ''
    });

    const handleSaveMeta = (e) => {
        e.preventDefault();
        onUpdateProjectMeta(project.id, {
            ...metaForm,
            deadline: metaForm.deadline ? new Date(metaForm.deadline).getTime() : null
        });
        setIsEditingMeta(false);
    };

    const handleAddResource = (e) => {
        e.preventDefault();
        if (!resourceForm.name || !resourceForm.link) return;
        onAddResource(project.id, resourceForm.name, resourceForm.link);
        setResourceForm({ name: '', link: '' });
        setIsAddingResource(false);
    };

    const TABS = [
        { id: 'objectives', label: '🎯 Objectives' },
        { id: 'pipeline', label: '🛣️ Pipeline' },
        { id: 'kanban', label: '📋 Kanban' },
        { id: 'results', label: '📈 Results' },
        { id: 'references', label: '📚 References' },
        { id: 'timeline', label: '🕒 Timeline' },
    ];

    return (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

            {/* Nav Back */}
            <div style={{ marginBottom: '1rem' }}>
                <button className="btn" onClick={onBack} style={{ paddingLeft: 0, color: 'hsl(var(--color-text-secondary))' }}>
                    ← Back to Projects
                </button>
            </div>

            {/* Project Header (Meta) */}
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
                {isEditingMeta ? (
                    <form onSubmit={handleSaveMeta} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Project Title</label>
                            <input className="input" value={metaForm.name} onChange={e => setMetaForm({ ...metaForm, name: e.target.value })} required />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Description</label>
                            <textarea className="input" value={metaForm.description} onChange={e => setMetaForm({ ...metaForm, description: e.target.value })} rows={2} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Current Stage</label>
                            <select className="input" value={metaForm.stage} onChange={e => setMetaForm({ ...metaForm, stage: e.target.value })}>
                                <option value="Literature Review">Literature Review</option>
                                <option value="Problem Formulation">Problem Formulation</option>
                                <option value="Methodology">Methodology & Design</option>
                                <option value="Implementation">Implementation</option>
                                <option value="Evaluation">Evaluation</option>
                                <option value="Writing">Writing</option>
                                <option value="Submitted">Submitted (Waiting)</option>
                                <option value="Camera-Ready">Camera-Ready</option>
                            </select>
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Target Venue</label>
                            <input className="input" placeholder="e.g. CVPR 2026" value={metaForm.targetVenue} onChange={e => setMetaForm({ ...metaForm, targetVenue: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Deadline</label>
                            <input className="input" type="date" value={metaForm.deadline} onChange={e => setMetaForm({ ...metaForm, deadline: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Overleaf Link</label>
                            <input className="input" type="url" placeholder="https://v2.overleaf.com/..." value={metaForm.overleafLink} onChange={e => setMetaForm({ ...metaForm, overleafLink: e.target.value })} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>GitHub Link</label>
                            <input className="input" type="url" placeholder="https://github.com/..." value={metaForm.githubLink} onChange={e => setMetaForm({ ...metaForm, githubLink: e.target.value })} />
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                            <button type="button" className="btn" onClick={() => setIsEditingMeta(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Save Metadata</button>
                        </div>
                    </form>
                ) : (
                    <div style={{ position: 'relative' }}>
                        <button
                            className="btn btn-secondary"
                            style={{ position: 'absolute', top: 0, right: 0, padding: '0.3rem 0.6rem', fontSize: '0.8rem' }}
                            onClick={() => setIsEditingMeta(true)}
                        >
                            ✏️ Edit Meta
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
                            <h1 style={{ margin: 0, color: 'hsl(var(--color-text-primary))', fontSize: '1.8rem' }}>{project.name}</h1>
                            <span style={{
                                background: 'hsl(var(--color-accent) / 0.1)', color: 'hsl(var(--color-accent))',
                                padding: '0.3rem 0.8rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', border: '1px solid hsl(var(--color-accent) / 0.2)'
                            }}>
                                {project.stage || 'Literature Review'}
                            </span>
                        </div>
                        <p style={{ color: 'hsl(var(--color-text-secondary))', marginBottom: '1.5rem', fontSize: '1.1rem' }}>{project.description}</p>

                        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap', borderTop: '1px solid hsl(var(--color-border))', paddingTop: '1rem' }}>
                            <div>
                                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Target Venue</strong>
                                <span style={{ fontWeight: 500 }}>{project.targetVenue || 'TBD'}</span>
                            </div>
                            <div>
                                <strong style={{ display: 'block', fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Deadline</strong>
                                <span style={{ fontWeight: 500, color: project.deadline && project.deadline < Date.now() ? 'red' : 'inherit' }}>
                                    {project.deadline ? new Date(project.deadline).toLocaleDateString() : 'No deadline set'}
                                </span>
                            </div>
                            {project.overleafLink && (
                                <div>
                                    <strong style={{ display: 'block', fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Manuscript</strong>
                                    <a href={project.overleafLink} target="_blank" rel="noopener noreferrer" className="btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ transform: 'translateY(1px)' }}>
                                            <path d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2ZM18 20H6V4H13V9H18V20ZM12 11C10.3431 11 9 12.3431 9 14C9 15.6569 10.3431 17 12 17C13.6569 17 15 15.6569 15 14C15 12.3431 13.6569 11 12 11ZM12 13C12.5523 13 13 13.4477 13 14C13 14.5523 12.5523 15 12 15C11.4477 15 11 14.5523 11 14C11 13.4477 11.4477 13 12 13Z" />
                                        </svg>
                                        Overleaf
                                    </a>
                                </div>
                            )}
                            {project.githubLink && (
                                <div>
                                    <strong style={{ display: 'block', fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Codebase</strong>
                                    <a href={project.githubLink} target="_blank" rel="noopener noreferrer" className="btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                        </svg>
                                        GitHub
                                    </a>
                                </div>
                            )}
                        </div>

                        {/* Project Links / Resources */}
                        <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid hsl(var(--color-border))' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <h3 style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))', margin: 0 }}>Project Resources & Links</h3>
                                <button className="btn" style={{ padding: '0.2rem 0.5rem', fontSize: '0.8rem' }} onClick={() => setIsAddingResource(!isAddingResource)}>
                                    {isAddingResource ? 'Cancel' : '+ Add Link'}
                                </button>
                            </div>

                            {isAddingResource && (
                                <form onSubmit={handleAddResource} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                                    <input className="input" placeholder="Name (e.g. Dataset URL)" style={{ flex: 1 }} value={resourceForm.name} onChange={e => setResourceForm({ ...resourceForm, name: e.target.value })} autoFocus required />
                                    <input className="input" type="url" placeholder="https://..." style={{ flex: 2 }} value={resourceForm.link} onChange={e => setResourceForm({ ...resourceForm, link: e.target.value })} required />
                                    <button type="submit" className="btn btn-primary">Save</button>
                                </form>
                            )}

                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                {(!project.resources || project.resources.filter(r => !r.deletedAt).length === 0) ? (
                                    <span style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))', fontStyle: 'italic' }}>No additional links saved.</span>
                                ) : (
                                    project.resources.filter(r => !r.deletedAt).map(resource => (
                                        <div key={resource.id} style={{ display: 'flex', alignItems: 'center', background: 'hsl(var(--color-bg-main))', border: '1px solid hsl(var(--color-border))', borderRadius: '4px', overflow: 'hidden' }}>
                                            <a href={resource.link} target="_blank" rel="noopener noreferrer" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', color: 'hsl(var(--color-text-primary))', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                🔗 {resource.name}
                                            </a>
                                            <button onClick={() => { if (confirm('Remove link?')) onDeleteResource(project.id, resource.id); }} style={{ padding: '0.4rem 0.6rem', background: 'transparent', border: 'none', borderLeft: '1px solid hsl(var(--color-border))', color: 'red', cursor: 'pointer', opacity: 0.6 }}>
                                                ×
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* AI Auto-Summary Panel */}
            <div className="card" style={{ marginBottom: '1.5rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: aiSummary ? '1rem' : 0 }}>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '1rem' }}>🤖 AI Project Summary</h3>
                        <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Auto-generated from research logs using Gemini</p>
                    </div>
                    <button
                        className="btn btn-primary"
                        onClick={handleGenerateSummary}
                        disabled={isSummarizing}
                        style={{ minWidth: '130px' }}
                    >
                        {isSummarizing ? '⏳ Generating...' : '✨ Generate Summary'}
                    </button>
                </div>
                {aiSummary && (
                    <div style={{ marginTop: '1rem', padding: '1rem', background: 'hsl(var(--color-bg-main))', borderRadius: '8px', border: '1px solid hsl(var(--color-border))' }}>
                        <ReactMarkdown>{aiSummary}</ReactMarkdown>
                    </div>
                )}
            </div>

            {/* Tabs Navigation */}
            <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '2px solid hsl(var(--color-border))', marginBottom: '1.5rem' }}>
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        style={{
                            padding: '0.8rem 1.5rem',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === tab.id ? '2px solid hsl(var(--color-accent))' : '2px solid transparent',
                            marginBottom: '-2px',
                            color: activeTab === tab.id ? 'hsl(var(--color-accent))' : 'hsl(var(--color-text-secondary))',
                            fontWeight: activeTab === tab.id ? 600 : 500,
                            cursor: 'pointer',
                            fontSize: '1rem',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content Area */}
            <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                {activeTab === 'objectives' && (
                    <div style={{ flex: 1 }}>
                        <ProjectObjectives project={project} onUpdateProjectMeta={onUpdateProjectMeta} />
                    </div>
                )}
                {activeTab === 'pipeline' && (
                    <div style={{ flex: 1 }}>
                        <ProjectPipeline project={project} onUpdateProjectMeta={onUpdateProjectMeta} />
                    </div>
                )}
                {activeTab === 'kanban' && (
                    <div style={{ flex: 1, minHeight: 0 }}>
                        <ProjectKanban project={project} onManageList={onManageList} />
                    </div>
                )}
                {activeTab === 'results' && (
                    <div style={{ flex: 1, minHeight: 0 }}>
                        <ProjectResults project={project} onUpdateProjectMeta={onUpdateProjectMeta} />
                    </div>
                )}
                {activeTab === 'references' && (
                    <div style={{ flex: 1, minHeight: 0 }}>
                        <ProjectReferences project={project} onManageList={onManageList} />
                    </div>
                )}
                {activeTab === 'timeline' && (
                    <div style={{ flex: 1, minHeight: 0 }}>
                        <ProjectTimeline
                            project={project}
                            logs={logs}
                            onAddLog={onAddLog}
                            onUpdateLog={onUpdateLog}
                            onDeleteLog={onDeleteLog}
                            onUpdateProjectSchema={onUpdateProjectSchema}
                            onUpdateProjectMeta={onUpdateProjectMeta}
                            onManageList={onManageList}
                        />
                    </div>
                )}
            </div>

        </div>
    );
}
