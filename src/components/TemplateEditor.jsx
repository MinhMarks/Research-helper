import { useState } from 'react';

export function TemplateEditor({ templates = [], onSave, onClose }) {
    const [list, setList] = useState(templates);
    const [activeIndex, setActiveIndex] = useState(null);

    const addTemplate = () => {
        setList([...list, { id: crypto.randomUUID(), name: 'New Template', content: '## Objective\n\n## Progress\n\n## Blockers\n' }]);
        setActiveIndex(list.length);
    };

    const updateActive = (key, value) => {
        if (activeIndex === null) return;
        setList(prev => {
            const newList = [...prev];
            newList[activeIndex] = { ...newList[activeIndex], [key]: value };
            return newList;
        });
    };

    const removeTemplate = (index, e) => {
        e.stopPropagation();
        const newList = list.filter((_, i) => i !== index);
        setList(newList);
        if (activeIndex === index) setActiveIndex(null);
        else if (activeIndex > index) setActiveIndex(activeIndex - 1);
    };

    const handleSave = () => {
        const valid = list.filter(t => t.name.trim() !== '');
        onSave(valid);
    };

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div className="card" style={{ width: '800px', maxWidth: '90%', display: 'flex', flexDirection: 'column', height: '600px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid hsl(var(--color-border))' }}>
                    <h2 style={{ margin: 0 }}>Log Templates</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                </div>

                <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
                    {/* Left sidebar: Template List */}
                    <div style={{ width: '250px', borderRight: '1px solid hsl(var(--color-border))', padding: '1rem', overflowY: 'auto' }}>
                        {list.map((t, i) => (
                            <div
                                key={t.id}
                                onClick={() => setActiveIndex(i)}
                                style={{
                                    padding: '0.8rem',
                                    marginBottom: '0.5rem',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    background: activeIndex === i ? 'hsl(var(--color-accent) / 0.1)' : 'transparent',
                                    border: activeIndex === i ? '1px solid hsl(var(--color-accent))' : '1px solid transparent',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}
                            >
                                <span style={{ fontWeight: activeIndex === i ? 600 : 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</span>
                                <button onClick={(e) => removeTemplate(i, e)} style={{ border: 'none', background: 'none', color: 'red', cursor: 'pointer', opacity: 0.6 }}>×</button>
                            </div>
                        ))}
                        <button className="btn" onClick={addTemplate} style={{ width: '100%', marginTop: '0.5rem' }}>+ New Template</button>
                    </div>

                    {/* Right area: Editor */}
                    <div style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
                        {activeIndex !== null && list[activeIndex] ? (
                            <>
                                <div>
                                    <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Template Name</label>
                                    <input
                                        className="input"
                                        value={list[activeIndex].name}
                                        onChange={e => updateActive('name', e.target.value)}
                                    />
                                </div>
                                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Markdown Content</label>
                                    <textarea
                                        className="input"
                                        value={list[activeIndex].content}
                                        onChange={e => updateActive('content', e.target.value)}
                                        style={{ flex: 1, fontFamily: '"Fira Code", monospace', resize: 'none' }}
                                    />
                                </div>
                            </>
                        ) : (
                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'hsl(var(--color-text-secondary))' }}>
                                Select a template to edit
                            </div>
                        )}
                    </div>
                </div>

                <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid hsl(var(--color-border))', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button className="btn" onClick={onClose}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleSave}>Save Templates</button>
                </div>
            </div>
        </div>
    );
}
