import { useState } from 'react';

export function SchemaEditor({ schema = [], onSave, onClose }) {
    const [fields, setFields] = useState(schema);

    const addField = () => {
        setFields([...fields, { id: crypto.randomUUID(), name: '', type: 'text' }]);
    };

    const updateField = (id, key, value) => {
        setFields(prev => prev.map(f => f.id === id ? { ...f, [key]: value } : f));
    };

    const removeField = (id) => {
        setFields(prev => prev.filter(f => f.id !== id));
    };

    const handleSave = () => {
        // Filter out empty names
        const validFields = fields.filter(f => f.name.trim() !== '');
        onSave(validFields);
    };

    return (
        <div className="modal-backdrop">
            <div className="card" style={{ width: '500px', maxWidth: '90%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Project Settings</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Custom Fields</h3>
                    <p style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))', marginBottom: '1rem' }}>
                        Define custom fields to track for logs in this project (e.g., "Model Type", "Learning Rate").
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
                        {fields.map(field => (
                            <div key={field.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                <input
                                    className="input"
                                    placeholder="Field Name"
                                    value={field.name}
                                    onChange={e => updateField(field.id, 'name', e.target.value)}
                                    style={{ flex: 1, padding: '0.4rem' }}
                                />
                                <select
                                    className="input"
                                    value={field.type}
                                    onChange={e => updateField(field.id, 'type', e.target.value)}
                                    style={{ width: '100px', padding: '0.4rem' }}
                                >
                                    <option value="text">Text</option>
                                    <option value="number">Number</option>
                                </select>
                                <button
                                    onClick={() => removeField(field.id)}
                                    style={{ border: 'none', background: 'hsl(0 80% 95%)', color: 'red', width: '2rem', height: '2rem', borderRadius: '4px', cursor: 'pointer' }}
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={addField}
                        className="btn"
                        style={{ marginTop: '1rem', width: '100%', border: '1px dashed hsl(var(--color-border))' }}
                    >
                        + Add Field
                    </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', paddingTop: '1rem', borderTop: '1px solid hsl(var(--color-border))' }}>
                    <button className="btn" onClick={onClose}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleSave}>Save Changes</button>
                </div>
            </div>
        </div>
    );
}
