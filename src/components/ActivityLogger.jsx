
import React, { useState, useEffect } from 'react';

export function ActivityLogger({ isOpen, onClose, onLog }) {
    const [type, setType] = useState('read');
    const [amount, setAmount] = useState('');

    // Reset fields when opening
    useEffect(() => {
        if (isOpen) {
            setAmount('');
        }
    }, [isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!amount) return;

        onLog(type, parseInt(amount));
        setAmount('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <>
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 999 }} onClick={onClose}></div>
            <div style={{
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'hsl(var(--color-bg-card))',
                padding: '20px',
                borderRadius: '12px',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 1000,
                width: '300px',
                color: 'hsl(var(--color-text-primary))'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <h3 style={{ margin: 0 }}>Log Activity</h3>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'hsl(var(--color-text-secondary))' }}>×</button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9em' }}>Activity Type</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button type="button"
                                onClick={() => setType('read')}
                                style={{ flex: 1, padding: '8px', border: type === 'read' ? '2px solid hsl(var(--color-accent))' : '1px solid hsl(var(--color-border))', borderRadius: '6px', background: type === 'read' ? 'hsla(var(--color-accent) / 0.1)' : 'hsl(var(--color-bg-card))', color: 'hsl(var(--color-text-primary))' }}>
                                📚 Read
                            </button>
                            <button type="button"
                                onClick={() => setType('write')}
                                style={{ flex: 1, padding: '8px', border: type === 'write' ? '2px solid hsl(var(--color-accent))' : '1px solid hsl(var(--color-border))', borderRadius: '6px', background: type === 'write' ? 'hsla(var(--color-accent) / 0.1)' : 'hsl(var(--color-bg-card))', color: 'hsl(var(--color-text-primary))' }}>
                                ✍️ Write
                            </button>
                            <button type="button"
                                onClick={() => setType('code')}
                                style={{ flex: 1, padding: '8px', border: type === 'code' ? '2px solid hsl(var(--color-accent))' : '1px solid hsl(var(--color-border))', borderRadius: '6px', background: type === 'code' ? 'hsla(var(--color-accent) / 0.1)' : 'hsl(var(--color-bg-card))', color: 'hsl(var(--color-text-primary))' }}>
                                💻 Code
                            </button>
                        </div>
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9em' }}>
                            {type === 'read' ? 'Pages Read' : type === 'write' ? 'Words Written' : 'Hours Coded'}
                        </label>
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0"
                            style={{ width: '100%', padding: '8px', border: '1px solid hsl(var(--color-border))', borderRadius: '6px', fontSize: '1.1em', background: 'hsl(var(--color-bg-card))', color: 'hsl(var(--color-text-primary))' }}
                            autoFocus
                        />
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{ flex: 1, padding: '10px', background: 'hsl(var(--color-bg-main))', border: 'none', color: 'hsl(var(--color-text-secondary))', borderRadius: '6px', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            style={{ flex: 2, padding: '10px', background: 'hsl(var(--color-accent))', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
                        >
                            Log It!
                        </button>
                    </div>
                </form>
            </div>
        </>
    );
}
