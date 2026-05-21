import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { SchemaEditor } from './SchemaEditor';
import { TemplateEditor } from './TemplateEditor';

export function ProjectTimeline({
    project, logs,
    onAddLog, onUpdateLog, onDeleteLog,
    onUpdateProjectSchema, onUpdateProjectMeta, onManageList
}) {
    const [isWriting, setIsWriting] = useState(false);
    const [newLogTitle, setNewLogTitle] = useState('');
    const [newLogContent, setNewLogContent] = useState('');
    const [newMetrics, setNewMetrics] = useState({});

    const [editingLogId, setEditingLogId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [editMetrics, setEditMetrics] = useState({});

    // Modals
    const [showSchema, setShowSchema] = useState(false);
    const [showTemplates, setShowTemplates] = useState(false);

    // Schema updates
    const handleSaveSchema = (newSchema) => {
        onUpdateProjectSchema(project.id, newSchema);
        setShowSchema(false);
    };

    // Template updates
    const handleSaveTemplates = (newTemplates) => {
        onUpdateProjectMeta(project.id, { templates: newTemplates });
        setShowTemplates(false);
    };

    const applyTemplate = (e) => {
        const templateId = e.target.value;
        if (!templateId) return;
        const template = project.templates?.find(t => t.id === templateId);
        if (template) {
            if (newLogContent.trim() && !confirm('Overwrite current notes with template?')) return;
            setNewLogContent(template.content);
        }
        e.target.value = ''; // Reset dropdown
    };

    const handleAddLog = (e) => {
        e.preventDefault();
        if (!newLogContent.trim() && !newLogTitle.trim()) return;

        // Signature: (projectId, title, content, metrics = null, images = [], customData = {})
        onAddLog(project.id, newLogTitle, newLogContent, null, [], newMetrics);

        setNewLogTitle('');
        setNewLogContent('');
        setNewMetrics({});
        setIsWriting(false);
    };

    const handleUpdateLog = (logId) => {
        if (!editContent.trim() && !editTitle.trim()) return;
        // Signature: updateLog = (logId, title, content, metrics, images, customData)
        onUpdateLog(logId, editTitle, editContent, null, [], editMetrics);
        setEditingLogId(null);
        setEditTitle('');
        setEditContent('');
        setEditMetrics({});
    };

    const startEditing = (log) => {
        setEditingLogId(log.id);
        setEditTitle(log.title || '');
        setEditContent(log.content);
        setEditMetrics(log.customData || {});
    };

    return (
        <div style={{ paddingBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h2 style={{ margin: '0 0 0.5rem 0', color: 'hsl(var(--color-text-primary))' }}>Timeline Logs</h2>
                    <p style={{ color: 'hsl(var(--color-text-secondary))', margin: 0 }}>
                        Your chronological diary with custom metrics and templates.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn" onClick={() => setShowSchema(true)} title="Define Metrics">⚙️ Metrics</button>
                    <button className="btn" onClick={() => setShowTemplates(true)} title="Manage Templates">📝 Templates</button>
                    <button
                        className="btn btn-primary"
                        onClick={() => setIsWriting(!isWriting)}
                    >
                        {isWriting ? 'Cancel' : '+ New Entry'}
                    </button>
                </div>
            </div>

            {isWriting && (
                <div className="card glass-panel animate-fade-in" style={{ marginBottom: '2rem', border: '1px solid hsl(var(--color-accent) / 0.3)' }}>
                    <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <select className="input" onChange={applyTemplate} style={{ width: '200px' }}>
                            <option value="">-- Apply Template --</option>
                            {project.templates?.map(t => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                    </div>

                    <form onSubmit={handleAddLog} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <input
                            className="input"
                            autoFocus
                            placeholder="Entry Title (Optional)"
                            value={newLogTitle}
                            onChange={e => setNewLogTitle(e.target.value)}
                            style={{ fontWeight: 600, fontSize: '1rem' }}
                        />
                        <textarea
                            className="input"
                            placeholder="What did you work on today? Supports Markdown."
                            rows={6}
                            value={newLogContent}
                            onChange={e => setNewLogContent(e.target.value)}
                            style={{ resize: 'vertical', fontFamily: '"Fira Code", monospace', fontSize: '0.9rem' }}
                        />

                        {project.schema?.length > 0 && (
                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', background: 'hsl(var(--color-bg-base))', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                                {project.schema.map(field => (
                                    <div key={field.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                        <label style={{ fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase' }}>{field.name}</label>
                                        <input
                                            className="input"
                                            type={field.type === 'number' ? 'number' : 'text'}
                                            value={newMetrics[field.id] || ''}
                                            onChange={e => setNewMetrics({ ...newMetrics, [field.id]: e.target.value })}
                                            style={{ width: '120px', padding: '0.4rem' }}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <button type="button" className="btn" onClick={() => setIsWriting(false)}>Cancel</button>
                            <button type="submit" className="btn btn-primary">Post Log</button>
                        </div>
                    </form>
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative' }}>
                {logs.length > 0 && <div style={{ position: 'absolute', left: '15px', top: '10px', bottom: '10px', width: '2px', background: 'hsl(var(--color-border))', zIndex: 0 }} />}

                {logs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'hsl(var(--color-text-secondary))' }}>
                        <p>No timeline entries yet. Add one to start tracking!</p>
                    </div>
                ) : (
                    logs.sort((a, b) => b.timestamp - a.timestamp).map(log => (
                        <div key={log.id} style={{ display: 'flex', gap: '1.5rem', position: 'relative', zIndex: 1 }}>
                            <div style={{
                                width: '12px', height: '12px', borderRadius: '50%', background: 'hsl(var(--color-accent))',
                                border: '3px solid hsl(var(--color-bg-base))', marginTop: '6px', marginLeft: '10px', flexShrink: 0
                            }} />

                            <div className="card" style={{ flex: 1, padding: '1.5rem', marginLeft: '-0.5rem', border: '1px solid hsl(var(--color-border))' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                    <div style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))', fontWeight: 600 }}>
                                        {new Date(log.timestamp).toLocaleString(undefined, {
                                            weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                                        })}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={() => startEditing(log)} style={{ border: 'none', background: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer', padding: '0 0.5rem' }}>✏️</button>
                                        <button onClick={() => { if (confirm('Delete log?')) onDeleteLog(log.id) }} style={{ border: 'none', background: 'none', color: 'red', opacity: 0.6, cursor: 'pointer', padding: '0 0.5rem' }}>×</button>
                                    </div>
                                </div>

                                {editingLogId === log.id ? (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                        <input
                                            className="input"
                                            autoFocus
                                            placeholder="Entry Title"
                                            value={editTitle}
                                            onChange={e => setEditTitle(e.target.value)}
                                            style={{ fontWeight: 600, fontSize: '1rem' }}
                                        />
                                        <textarea
                                            className="input"
                                            rows={8}
                                            value={editContent}
                                            onChange={e => setEditContent(e.target.value)}
                                            style={{ resize: 'vertical', fontFamily: '"Fira Code", monospace', fontSize: '0.9rem' }}
                                        />

                                        {project.schema?.length > 0 && (
                                            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', background: 'hsl(var(--color-bg-base))', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                                                {project.schema.map(field => (
                                                    <div key={field.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                                        <label style={{ fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase' }}>{field.name}</label>
                                                        <input
                                                            className="input"
                                                            type={field.type === 'number' ? 'number' : 'text'}
                                                            value={editMetrics[field.id] || ''}
                                                            onChange={e => setEditMetrics({ ...editMetrics, [field.id]: e.target.value })}
                                                            style={{ width: '120px', padding: '0.4rem' }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                            <button className="btn" onClick={() => setEditingLogId(null)}>Cancel</button>
                                            <button className="btn btn-primary" onClick={() => handleUpdateLog(log.id)}>Save</button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {/* Render Custom Metrics if they exist on the log */}
                                        {log.customData && Object.keys(log.customData).length > 0 && (
                                            <div style={{
                                                display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem',
                                                padding: '0.75rem', background: 'hsl(var(--color-bg-main))', borderRadius: 'var(--radius-md)',
                                                border: '1px solid hsl(var(--color-border))'
                                            }}>
                                                {Object.entries(log.customData).map(([key, val]) => {
                                                    const fieldDef = project.schema?.find(f => f.id === key);
                                                    if (!val || !fieldDef) return null;
                                                    return (
                                                        <div key={key} style={{ display: 'flex', gap: '0.5rem', alignItems: 'baseline' }}>
                                                            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--color-text-secondary))', textTransform: 'uppercase', fontWeight: 600 }}>
                                                                {fieldDef.name}:
                                                            </span>
                                                            <span style={{ fontFamily: 'monospace', color: 'hsl(var(--color-accent))' }}>{val}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        <div className="markdown-content">
                                            {log.title && <h3 style={{ margin: '0 0 0.5rem 0', color: 'hsl(var(--color-text-primary))' }}>{log.title}</h3>}
                                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                {log.content}
                                            </ReactMarkdown>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {showSchema && (
                <SchemaEditor
                    schema={project.schema || []}
                    onSave={handleSaveSchema}
                    onClose={() => setShowSchema(false)}
                />
            )}
            {showTemplates && (
                <TemplateEditor
                    templates={project.templates || []}
                    onSave={handleSaveTemplates}
                    onClose={() => setShowTemplates(false)}
                />
            )}
        </div>
    );
}
