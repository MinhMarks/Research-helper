import { useState } from 'react';

export function CheatSheetModal({ project, onManageList, onClose }) {
    const [csLabel, setCsLabel] = useState('');
    const [csCode, setCsCode] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const cheatsheet = project.cheatsheet || [];

    const filteredSheets = cheatsheet.filter(item =>
        item.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleAdd = (e) => {
        e.preventDefault();
        if (!csCode.trim()) return;

        onManageList(project.id, 'cheatsheet', 'add', { label: csLabel, code: csCode });
        setCsLabel('');
        setCsCode('');
    };

    const deleteItem = (id) => {
        onManageList(project.id, 'cheatsheet', 'delete', { id });
    };

    return (
        <div className="modal-backdrop">
            <div className="card" style={{ width: '600px', maxWidth: '95%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Cheat Sheet 📋</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                </div>

                <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexDirection: 'column' }}>
                    <input
                        className="input"
                        placeholder="Label (e.g. Run Server)"
                        value={csLabel}
                        onChange={e => setCsLabel(e.target.value)}
                        style={{ borderRadius: '4px' }}
                    />
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                            className="input"
                            placeholder="Command / Path"
                            value={csCode}
                            onChange={e => setCsCode(e.target.value)}
                            style={{ flex: 1, fontFamily: 'monospace', borderRadius: '4px' }}
                        />
                        <button type="submit" className="btn btn-primary" style={{ fontSize: '1.2rem', padding: '0 0.8rem' }}>+</button>
                    </div>
                </form>

                <div style={{ paddingBottom: '1rem', borderBottom: '1px solid hsl(var(--color-border))', marginBottom: '1rem' }}>
                    <input
                        className="input"
                        placeholder="🔍 Search snippets..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ padding: '0.5rem' }}
                    />
                </div>

                <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {filteredSheets.length === 0 && <p style={{ color: 'hsl(var(--color-text-secondary))', textAlign: 'center' }}>No snippets found.</p>}
                    {filteredSheets.map(item => (
                        <div key={item.id} style={{ padding: '0.75rem', background: 'hsl(var(--color-bg-main))', borderRadius: '6px', border: '1px solid hsl(var(--color-border))' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.label}</span>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button
                                        onClick={() => {
                                            navigator.clipboard.writeText(item.code);
                                        }}
                                        className="btn"
                                        style={{ padding: '0.2rem 0.6rem', fontSize: '0.8rem' }}
                                        title="Copy to Clipboard"
                                    >
                                        📋 Copy
                                    </button>
                                    <button
                                        onClick={() => deleteItem(item.id)}
                                        style={{ border: 'none', background: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer', fontSize: '1.1rem' }}
                                        title="Delete"
                                    >
                                        ×
                                    </button>
                                </div>
                            </div>
                            <code style={{
                                display: 'block', background: 'hsla(var(--color-text-primary) / 0.1)', padding: '0.5rem',
                                borderRadius: '4px', fontSize: '0.9rem', fontFamily: 'monospace', overflowX: 'auto', color: 'hsl(var(--color-text-primary))'
                            }}>
                                {item.code}
                            </code>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
