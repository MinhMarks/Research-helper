import { useState, useRef, useEffect } from 'react';

export function EditLogModal({ log, project, onSave, onClose }) {
    const [title, setTitle] = useState(log.title || '');
    const [content, setContent] = useState(log.content || '');
    const [customValues, setCustomValues] = useState(log.customData || {});
    const [metricName, setMetricName] = useState(log.metrics?.name || '');
    const [metricValue, setMetricValue] = useState(log.metrics?.value || '');

    // Note: We are currently NOT supporting editing images in this simple version
    // to keep complexity low, but we preserve existing images.

    useEffect(() => {
        // Ensure all schema fields have at least an empty string
        if (project.schema) {
            const initial = { ...log.customData };
            project.schema.forEach(field => {
                if (initial[field.id] === undefined) initial[field.id] = '';
            });
            setCustomValues(initial);
        }
    }, [project.schema, log.customData]);

    const handleSubmit = (e) => {
        e.preventDefault();

        let metrics = null;
        if (metricName && metricValue) {
            metrics = { name: metricName, value: metricValue };
        }

        onSave(log.id, title, content, metrics, log.images, customValues);
        onClose();
    };

    return (
        <div className="modal-backdrop">
            <div className="card" style={{ width: '600px', maxWidth: '95%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                <h2 style={{ marginBottom: '1rem' }}>Edit Log Entry</h2>

                <form id="edit-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.25rem', fontWeight: 500 }}>Title (Optional)</label>
                        <input
                            className="input"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            style={{ width: '100%' }}
                            placeholder="e.g. Brainstorming session"
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Content (Markdown)</label>
                        <textarea
                            className="input"
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            rows={6}
                            style={{ width: '100%', resize: 'vertical' }}
                        />
                    </div>

                    {project.schema && project.schema.length > 0 && (
                        <div style={{ padding: '1rem', background: 'hsl(var(--color-bg-main))', borderRadius: 'var(--radius-md)' }}>
                            <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>Custom Fields</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem' }}>
                                {project.schema.map(field => (
                                    <div key={field.id}>
                                        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'hsl(var(--color-text-secondary))', marginBottom: '0.2rem' }}>
                                            {field.name}
                                        </label>
                                        <input
                                            className="input"
                                            type={field.type === 'number' ? 'number' : 'text'}
                                            value={customValues[field.id] || ''}
                                            onChange={e => setCustomValues({ ...customValues, [field.id]: e.target.value })}
                                            style={{ width: '100%' }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div style={{ padding: '1rem', border: '1px dashed hsl(var(--color-border))', borderRadius: 'var(--radius-md)' }}>
                        <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>Legacy Metrics (Optional)</h4>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input className="input" placeholder="Name" value={metricName} onChange={e => setMetricName(e.target.value)} />
                            <input className="input" placeholder="Value" value={metricValue} onChange={e => setMetricValue(e.target.value)} />
                        </div>
                    </div>
                </form>

                <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button type="button" className="btn" onClick={onClose}>Cancel</button>
                    <button type="submit" form="edit-form" className="btn btn-primary">Save Changes</button>
                </div>
            </div>
        </div>
    );
}
