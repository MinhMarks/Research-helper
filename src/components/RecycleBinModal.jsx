import { useState } from 'react';

export function RecycleBinModal({ project, logs, onRestoreLog, onRestoreItem, onEmptyBin, onClose }) {
    const [activeTab, setActiveTab] = useState('logs');

    // Filter deleted items
    const deletedLogs = logs.filter(l => l.projectId === project.id && l.deletedAt);
    const deletedResources = (project.resources || []).filter(i => i.deletedAt);
    const deletedTemplates = (project.templates || []).filter(i => i.deletedAt);
    const deletedTodos = (project.todos || []).filter(i => i.deletedAt);
    const deletedIdeas = (project.ideas || []).filter(i => i.deletedAt);
    const deletedCheatsheet = (project.cheatsheet || []).filter(i => i.deletedAt);

    const getDeletedCount = (list) => list.length;

    return (
        <div className="modal-backdrop">
            <div className="card" style={{ width: '800px', maxWidth: '95%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Recycle Bin ♻️</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', overflowX: 'auto', borderBottom: '1px solid #eee' }}>
                    {['logs', 'resources', 'templates', 'todos', 'ideas', 'cheatsheet'].map(tab => {
                        const count = getDeletedCount({
                            logs: deletedLogs,
                            resources: deletedResources,
                            templates: deletedTemplates,
                            todos: deletedTodos,
                            ideas: deletedIdeas,
                            cheatsheet: deletedCheatsheet
                        }[tab]);

                        return (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                style={{
                                    padding: '0.5rem 1rem',
                                    border: 'none',
                                    background: 'none',
                                    borderBottom: activeTab === tab ? '2px solid hsl(var(--color-accent))' : 'none',
                                    fontWeight: activeTab === tab ? 'bold' : 'normal',
                                    cursor: 'pointer',
                                    textTransform: 'capitalize'
                                }}
                            >
                                {tab} ({count})
                            </button>
                        );
                    })}
                </div>

                <div style={{ flex: 1, overflowY: 'auto' }}>
                    {activeTab === 'logs' && (
                        <div>
                            {deletedLogs.length === 0 && <p style={{ color: '#888', textAlign: 'center' }}>No deleted logs.</p>}
                            {deletedLogs.map(log => (
                                <div key={log.id} style={{ padding: '0.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ maxWidth: '80%' }}>
                                        <div style={{ fontSize: '0.8rem', color: '#888' }}>{new Date(log.timestamp).toLocaleString()}</div>
                                        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{log.content.substring(0, 50)}...</div>
                                    </div>
                                    <button className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem' }} onClick={() => onRestoreLog(log.id)}>Restore ↩️</button>
                                </div>
                            ))}
                        </div>
                    )}

                    {activeTab !== 'logs' && (
                        <div>
                            {/* Generic List Renderer */}
                            {(() => {
                                const listName = activeTab;
                                const list = {
                                    resources: deletedResources,
                                    templates: deletedTemplates,
                                    todos: deletedTodos,
                                    ideas: deletedIdeas,
                                    cheatsheet: deletedCheatsheet
                                }[listName];

                                if (list.length === 0) return <p style={{ color: '#888', textAlign: 'center' }}>No deleted items.</p>;

                                return list.map(item => (
                                    <div key={item.id} style={{ padding: '0.5rem', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>{item.name || item.text || item.label}</div>
                                        <button className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.2rem 0.6rem' }} onClick={() => onRestoreItem(project.id, listName, item.id)}>Restore ↩️</button>
                                    </div>
                                ));
                            })()}
                        </div>
                    )}
                </div>

                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button className="btn" onClick={onClose}>Close</button>
                    <button
                        className="btn"
                        style={{ color: 'red', borderColor: 'red' }}
                        onClick={() => {
                            if (confirm("Empty Recycle Bin? This will permanently delete all items in the bin.")) {
                                onEmptyBin(project.id);
                            }
                        }}
                    >
                        Empty Bin 🗑
                    </button>
                </div>
            </div>
        </div>
    );
}
