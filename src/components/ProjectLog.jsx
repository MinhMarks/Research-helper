import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { SchemaEditor } from './SchemaEditor';
import { ExportModal } from './ExportModal';
import { EditLogModal } from './EditLogModal';
import { ProductivityPanel } from './ProductivityPanel';
import { RecycleBinModal } from './RecycleBinModal';

function ResourceSection({ resources, onAdd, onDelete }) {
    const [name, setName] = useState('');
    const [link, setLink] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!name.trim() || !link.trim()) return;
        onAdd(name, link);
        setName('');
        setLink('');
        setIsAdding(false);
    };

    return (
        <div className="card" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ margin: 0 }}>Resources</h3>
                <button className="btn" style={{ fontSize: '0.8rem' }} onClick={() => setIsAdding(!isAdding)}>
                    {isAdding ? 'Cancel' : '+ Add'}
                </button>
            </div>

            {isAdding && (
                <form onSubmit={handleSubmit} style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid hsl(var(--color-border))' }}>
                    <input
                        className="input"
                        placeholder="Name (e.g. Paper Link)"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        style={{ marginBottom: '0.5rem' }}
                    />
                    <input
                        className="input"
                        placeholder="URL or Path"
                        value={link}
                        onChange={e => setLink(e.target.value)}
                        style={{ marginBottom: '0.5rem' }}
                    />
                    <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Add Resource</button>
                </form>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(!resources || resources.length === 0) && (
                    <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>No resources tracked.</p>
                )}
                {resources?.map(r => (
                    <div key={r.id} className="resource-item">
                        <a href={r.link} target="_blank" rel="noopener noreferrer" style={{ color: 'hsl(var(--color-accent))', textDecoration: 'none', fontWeight: 500 }}>
                            {r.name}
                        </a>
                        <button
                            onClick={() => onDelete(r.id)}
                            style={{ background: 'none', border: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer' }}
                            title="Remove"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

function ImageModal({ src, onClose }) {
    if (!src) return null;
    return (
        <div className="modal-backdrop" onClick={onClose}>
            <img src={src} className="log-image-full" onClick={e => e.stopPropagation()} />
            <button
                onClick={onClose}
                style={{ position: 'absolute', top: '2rem', right: '2rem', background: 'hsl(var(--color-bg-card))', color: 'hsl(var(--color-text-primary))', border: 'none', borderRadius: '50%', width: '3rem', height: '3rem', fontSize: '1.5rem', cursor: 'pointer', boxShadow: 'var(--shadow-md)' }}
            >
                ×
            </button>
        </div>
    );
}

export function ProjectLog({
    project, logs,
    onAddLog, onBack,
    onAddResource, onDeleteResource,
    onUpdateSchema, onDeleteLog, onUpdateLog,
    onAddTemplate, onDeleteTemplate, onManageList,
    onRestoreLog, onRestoreItem, onEmptyBin
}) {
    const [title, setTitle] = useState('');
    const [entry, setEntry] = useState('');
    const [pastedImages, setPastedImages] = useState([]);
    const [viewImage, setViewImage] = useState(null);
    const [customValues, setCustomValues] = useState({});

    // UI States
    const [showSettings, setShowSettings] = useState(false);
    const [showExport, setShowExport] = useState(false);
    const [showRecycleBin, setShowRecycleBin] = useState(false);
    const [editingLog, setEditingLog] = useState(null); // New state for edit modal
    const [showTemplates, setShowTemplates] = useState(false); // Template modal toggle
    const [showMetrics, setShowMetrics] = useState(false); // Legacy support for manual metrics
    const [metricName, setMetricName] = useState('');
    const [metricValue, setMetricValue] = useState('');
    const [searchLogTerm, setSearchLogTerm] = useState(''); // Search state

    const fileInputRef = useRef(null);

    // Initial custom values based on schema

    // Filter out deleted items for display
    const activeResources = (project.resources || []).filter(i => !i.deletedAt);
    const activeTemplates = (project.templates || []).filter(i => !i.deletedAt);

    // Search Logic
    const filteredLogs = logs.filter(log => {
        if (!searchLogTerm) return true;
        const term = searchLogTerm.toLowerCase();
        const matchesContent = log.content?.toLowerCase().includes(term);
        const matchesCustom = log.customData && Object.values(log.customData).some(v => String(v).toLowerCase().includes(term));
        return matchesContent || matchesCustom;
    });

    // We create a "soft" project object for child components that expect full project but we only want them to see active items
    // Actually, ProductivityPanel takes "project". We should wrap it.
    const activeProjectForPanel = {
        ...project,
        todos: (project.todos || []).filter(i => !i.deletedAt),
        ideas: (project.ideas || []).filter(i => !i.deletedAt),
        cheatsheet: (project.cheatsheet || []).filter(i => !i.deletedAt),
    };

    // Calculate total deleted items for badge
    const trashCount =
        logs.filter(l => l.projectId === project.id && l.deletedAt).length +
        (project.resources || []).filter(i => i.deletedAt).length +
        (project.templates || []).filter(i => i.deletedAt).length +
        (project.todos || []).filter(i => i.deletedAt).length +
        (project.ideas || []).filter(i => i.deletedAt).length +
        (project.cheatsheet || []).filter(i => i.deletedAt).length;

    useEffect(() => {
        if (project.schema) {
            const initial = {};
            project.schema.forEach(field => {
                initial[field.id] = '';
            });
            setCustomValues(initial);
        }
    }, [project.schema]);

    const handlePaste = (e) => {
        const items = e.clipboardData.items;
        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                const blob = item.getAsFile();
                const reader = new FileReader();
                reader.onload = (event) => {
                    setPastedImages(prev => [...prev, event.target.result]);
                };
                reader.readAsDataURL(blob);
            }
        }
    };

    const handleFileSelect = (e) => {
        const files = e.target.files;
        if (files) {
            for (const file of files) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    setPastedImages(prev => [...prev, event.target.result]);
                };
                reader.readAsDataURL(file);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!entry.trim() && !title.trim() && pastedImages.length === 0) return;

        let metrics = null;
        if (showMetrics && metricName && metricValue) {
            metrics = { name: metricName, value: metricValue };
        }

        const cleanCustomData = {};
        Object.entries(customValues).forEach(([key, val]) => {
            if (val && String(val).trim() !== '') cleanCustomData[key] = val;
        });

        onAddLog(project.id, title, entry, metrics, pastedImages, cleanCustomData);

        setTitle('');
        setEntry('');
        setPastedImages([]);
        // Reset custom values
        if (project.schema) {
            const initial = {};
            project.schema.forEach(field => initial[field.id] = '');
            setCustomValues(initial);
        }
        setMetricName('');
        setMetricValue('');
        setShowMetrics(false);
    };

    return (
        <div className="animate-fade-in">
            <ImageModal src={viewImage} onClose={() => setViewImage(null)} />

            {showSettings && (
                <SchemaEditor
                    schema={project.schema || []}
                    onSave={(newSchema) => {
                        onUpdateSchema(project.id, newSchema);
                        setShowSettings(false);
                    }}
                    onClose={() => setShowSettings(false)}
                />
            )}

            {showExport && (
                <ExportModal
                    project={project}
                    logs={logs}
                    onClose={() => setShowExport(false)}
                />
            )}

            {editingLog && (
                <EditLogModal
                    log={editingLog}
                    project={project}
                    onSave={onUpdateLog}
                    onClose={() => setEditingLog(null)}
                />
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <button className="btn" onClick={onBack} style={{ paddingLeft: 0, color: 'hsl(var(--color-text-secondary))' }}>
                    ← Back to Projects
                </button>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn" onClick={() => setShowExport(true)} style={{ color: 'hsl(var(--color-text-secondary))' }}>
                        📤 Export
                    </button>
                    <button className="btn" onClick={() => setShowRecycleBin(true)} style={{ color: 'hsl(var(--color-text-secondary))' }}>
                        ♻️ Bin {trashCount > 0 && <span style={{ background: 'hsl(0, 84%, 60%)', color: 'white', borderRadius: '10px', padding: '0 5px', fontSize: '0.7rem' }}>{trashCount}</span>}
                    </button>
                    <button className="btn" onClick={() => setShowSettings(true)} style={{ color: 'hsl(var(--color-accent))' }}>
                        ⚙ Project Settings (Fields)
                    </button>
                </div>
            </div>

            <header style={{ marginBottom: '2rem' }}>
                <h1 style={{ color: 'hsl(var(--color-accent))' }}>{project.name}</h1>
                <p style={{ fontSize: '1.1rem', color: 'hsl(var(--color-text-secondary))' }}>{project.description}</p>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>

                {/* Left: Log History */}
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <h2 style={{ margin: 0 }}>Research Log</h2>
                        <input
                            className="input"
                            placeholder="🔍 Search logs..."
                            value={searchLogTerm}
                            onChange={(e) => setSearchLogTerm(e.target.value)}
                            style={{ width: '200px', padding: '0.4rem', fontSize: '0.9rem' }}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {filteredLogs.length === 0 ? (
                            <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'hsl(var(--color-text-secondary))' }}>
                                <p>{searchLogTerm ? 'No logs match your search.' : 'No logs yet. Record your first step!'}</p>
                            </div>
                        ) : (
                            filteredLogs.map(log => (
                                <div key={log.id} className="card" style={{ position: 'relative' }}>
                                    <div style={{
                                        position: 'absolute', top: '1.5rem', left: '-1rem', width: '0.5rem', height: '0.5rem',
                                        borderRadius: '50%', background: 'hsl(var(--color-accent))'
                                    }} />

                                    <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', gap: '0.5rem' }}>
                                        <button
                                            onClick={() => setEditingLog(log)}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', opacity: 0.6 }}
                                            title="Edit Log"
                                        >
                                            ✎
                                        </button>
                                        <button
                                            onClick={() => {
                                                if (confirm('Delete this log entry?')) onDeleteLog(log.id);
                                            }}
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', opacity: 0.6, color: 'red' }}
                                            title="Delete Log"
                                        >
                                            🗑
                                        </button>
                                    </div>

                                    {/* Markdown Content */}
                                    <div className="markdown-content">
                                        {log.title && <h3 style={{ margin: '0 0 0.5rem 0', color: 'hsl(var(--color-text-primary))' }}>{log.title}</h3>}
                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{log.content}</ReactMarkdown>
                                    </div>

                                    {/* Images */}
                                    {log.images && log.images.length > 0 && (
                                        <div className="log-image-grid">
                                            {log.images.map((img, idx) => (
                                                <img key={idx} src={img} className="log-image" onClick={() => setViewImage(img)} loading="lazy" />
                                            ))}
                                        </div>
                                    )}

                                    {/* Custom Data Fields */}
                                    {log.customData && Object.keys(log.customData).length > 0 && (
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.5rem' }}>
                                            {Object.entries(log.customData).map(([id, value]) => {
                                                const fieldDef = project.schema?.find(f => f.id === id);
                                                const label = fieldDef ? fieldDef.name : 'Unknown';

                                                return (
                                                    <div key={id} style={{ fontSize: '0.8rem', background: 'hsl(var(--color-bg-main))', padding: '0.2rem 0.6rem', borderRadius: '4px', border: '1px solid hsl(var(--color-border))' }}>
                                                        <span style={{ color: 'hsl(var(--color-text-secondary))' }}>{label}:</span> <strong>{value}</strong>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Legacy Metrics */}
                                    {log.metrics && (
                                        <div className="metrics-badge">
                                            <span style={{ color: 'hsl(var(--color-text-secondary))' }}>{log.metrics.name}:</span>
                                            <strong style={{ color: 'hsl(var(--color-accent))' }}>{log.metrics.value}</strong>
                                        </div>
                                    )}

                                    <div style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', textAlign: 'right', marginTop: '0.5rem' }}>
                                        {new Date(log.timestamp).toLocaleString()}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right: Resources & Add New Entry */}
                <div>
                    <ProductivityPanel
                        project={activeProjectForPanel}
                        onManageList={onManageList}
                    />

                    <ResourceSection
                        resources={activeResources}
                        onAdd={(name, link) => onAddResource(project.id, name, link)}
                        onDelete={(resId) => onDeleteResource(project.id, resId)}
                    />

                    <div className="card" style={{ position: 'sticky', top: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 style={{ margin: 0 }}>Add Entry</h3>
                            <div style={{ position: 'relative' }}>
                                <button className="btn" style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }} onClick={() => setShowTemplates(!showTemplates)}>
                                    📑 Templates
                                </button>
                                {showTemplates && (
                                    <div className="card" style={{
                                        position: 'absolute', top: '100%', right: 0, width: '250px', zIndex: 10,
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)', padding: '0.5rem'
                                    }}>
                                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                            <button className="btn btn-primary" style={{ flex: 1, fontSize: '0.8rem' }} onClick={() => {
                                                const name = prompt("Template functionality: Enter name for current text:");
                                                if (name) {
                                                    onAddTemplate(project.id, name, entry);
                                                    alert("Saved!");
                                                }
                                            }}>+ Save Current</button>
                                        </div>
                                        <ul style={{ listStyle: 'none', padding: 0, margin: 0, maxHeight: '200px', overflowY: 'auto' }}>
                                            {(!activeTemplates || activeTemplates.length === 0) && <li style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', textAlign: 'center' }}>No templates</li>}
                                            {activeTemplates.map(t => (
                                                <li key={t.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem', borderBottom: '1px solid hsl(var(--color-border))' }}>
                                                    <span
                                                        style={{ cursor: 'pointer', fontWeight: 500, fontSize: '0.9rem', flex: 1 }}
                                                        onClick={() => {
                                                            if (confirm('Load template? This will replace current text.')) {
                                                                setEntry(t.content);
                                                                setShowTemplates(false);
                                                            }
                                                        }}
                                                    >
                                                        {t.name}
                                                    </span>
                                                    <button onClick={() => onDeleteTemplate(project.id, t.id)} style={{ border: 'none', background: 'none', color: 'red', cursor: 'pointer' }}>×</button>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <input
                                className="input"
                                placeholder="Log Title (Optional)"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                style={{ width: '100%', marginBottom: '1rem', fontWeight: 600 }}
                            />
                            <textarea
                                className="input"
                                placeholder="Logs (Markdown supported)..."
                                value={entry}
                                onChange={(e) => setEntry(e.target.value)}
                                onPaste={handlePaste}
                                rows={6}
                                style={{ resize: 'vertical', marginBottom: '1rem', fontFamily: 'inherit' }}
                            />

                            {/* Dynamic Fields */}
                            {project.schema && project.schema.length > 0 && (
                                <div style={{ marginBottom: '1rem', padding: '0.75rem', background: 'hsl(var(--color-bg-main))', borderRadius: 'var(--radius-md)' }}>
                                    <h4 style={{ fontSize: '0.85rem', marginBottom: '0.5rem', color: 'hsl(var(--color-text-secondary))' }}>Custom Fields</h4>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.75rem' }}>
                                        {project.schema.map(field => (
                                            <div key={field.id}>
                                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'hsl(var(--color-text-secondary))', marginBottom: '0.2rem' }}>
                                                    {field.name}
                                                </label>
                                                <input
                                                    className="input"
                                                    type={field.type === 'number' ? 'number' : 'text'}
                                                    value={customValues[field.id] || ''}
                                                    onChange={e => setCustomValues({ ...customValues, [field.id]: e.target.value })}
                                                    style={{ padding: '0.4rem', fontSize: '0.85rem', width: '100%' }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Image & Legacy Metrics Toggle */}
                            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                                <button type="button" className="btn" style={{ flex: 1, fontSize: '0.85rem' }} onClick={() => fileInputRef.current?.click()}>
                                    📷 Add Image
                                </button>
                                <input type="file" ref={fileInputRef} style={{ display: 'none' }} accept="image/*" multiple onChange={handleFileSelect} />

                                <button type="button" className="btn" style={{ flex: 1, fontSize: '0.85rem' }} onClick={() => setShowMetrics(!showMetrics)}>
                                    📊 {showMetrics ? 'Hide Custom' : 'Add Legacy Metric'}
                                </button>
                            </div>

                            {/* Pasted Images Preview */}
                            {pastedImages.length > 0 && (
                                <div className="image-preview-area">
                                    {pastedImages.map((img, idx) => (
                                        <div key={idx} style={{ position: 'relative' }}>
                                            <img src={img} className="image-preview-thumb" />
                                            <button
                                                type="button"
                                                onClick={() => setPastedImages(prev => prev.filter((_, i) => i !== idx))}
                                                style={{ position: 'absolute', top: -5, right: -5, background: 'hsl(0, 84%, 60%)', color: 'white', border: 'none', borderRadius: '50%', width: '1.2rem', height: '1.2rem', cursor: 'pointer' }}
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {showMetrics && (
                                <div style={{ marginBottom: '1rem' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                        <input className="input" placeholder="Legacy Name" value={metricName} onChange={e => setMetricName(e.target.value)} />
                                        <input className="input" placeholder="Legacy Value" value={metricValue} onChange={e => setMetricValue(e.target.value)} />
                                    </div>
                                </div>
                            )}

                            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Log Activity</button>
                        </form>
                    </div>
                </div>

            </div>
        </div>
    );
}
