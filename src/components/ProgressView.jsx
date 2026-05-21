import React, { useState } from 'react';
import { ActivityChart } from './ActivityChart';

export function ProgressView({
    progressItems,
    stats, // [NEW] Received stats
    onAdd,
    onUpdate,
    onAddNote,
    onDelete,
    projects,
    onLogToProject
}) {
    const [tab, setTab] = useState('textbook'); // textbook, code, latex
    const [isAddFormOpen, setIsAddFormOpen] = useState(false);

    // Filter items by type
    const items = progressItems.filter(i => i.type === tab);
    const totalPagesRead = progressItems.filter(i => i.type === 'textbook').reduce((acc, curr) => acc + (curr.current || 0), 0);
    const activeCodeProjects = progressItems.filter(i => i.type === 'code' && i.current < 100).length;

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>

            {/* --- Header Dashboard --- */}
            <div style={{
                marginBottom: '2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
            }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#111827', fontWeight: '700' }}>Research Progress</h2>
                    <p style={{ margin: '5px 0 0 0', color: '#6b7280' }}>Track your reading and coding milestones.</p>
                </div>
                <div style={{ display: 'flex', gap: '3rem' }}>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#111827' }}>{totalPagesRead}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: '600', letterSpacing: '1px' }}>PAGES READ</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#111827' }}>{activeCodeProjects}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6b7280', fontWeight: '600', letterSpacing: '1px' }}>ACTIVE PROJECTS</div>
                    </div>
                </div>
            </div>

            {/* --- Controls --- */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '8px', background: '#f3f4f6', padding: '4px', borderRadius: '8px' }}>
                    <TabButton active={tab === 'textbook'} onClick={() => setTab('textbook')} label="Textbooks" />
                    <TabButton active={tab === 'code'} onClick={() => setTab('code')} label="Code" />
                    <TabButton active={tab === 'latex'} onClick={() => setTab('latex')} label="LaTeX" />
                </div>

                <button
                    onClick={() => setIsAddFormOpen(!isAddFormOpen)}
                    style={{
                        padding: '8px 16px',
                        background: isAddFormOpen ? '#d1d5db' : '#2563eb',
                        color: isAddFormOpen ? '#374151' : 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                    }}
                >
                    {isAddFormOpen ? 'Cancel' : '+ New Item'}
                </button>
            </div>

            {/* --- Chart Section --- */}
            {stats && stats.history && (
                <div style={{ marginBottom: '2rem' }}>
                    <ActivityChart history={stats.history} />
                </div>
            )}

            {/* --- Add Form (Collapsible) --- */}
            {isAddFormOpen && (
                <div style={{ marginBottom: '2rem', animation: 'fadeIn 0.2s' }}>
                    <AddItemForm type={tab} onAdd={(...args) => { onAdd(...args); setIsAddFormOpen(false); }} projects={projects} />
                </div>
            )}
            <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }`}</style>

            {/* --- List --- */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
                {items.map(item => (
                    <ProgressCard
                        key={item.id}
                        item={item}
                        onUpdate={(val) => onUpdate(item.id, val, onLogToProject)}
                        onAddNote={(txt) => onAddNote(item.id, txt)}
                        onDelete={() => onDelete(item.id)}
                        projects={projects}
                    />
                ))}
                {items.length === 0 && (
                    <div style={{
                        gridColumn: '1/-1',
                        textAlign: 'center',
                        padding: '4rem',
                        color: '#9ca3af',
                        background: '#f9fafb',
                        borderRadius: '12px',
                        border: '2px dashed #e5e7eb'
                    }}>
                        <div style={{ fontSize: '2rem', marginBottom: '10px' }}>🌱</div>
                        No items found. Start tracking by clicking <strong>+ New Item</strong>.
                    </div>
                )}
            </div>
        </div>
    );
}

function TabButton({ active, onClick, label }) {
    return (
        <button
            onClick={onClick}
            style={{
                padding: '6px 16px',
                border: 'none',
                background: active ? 'white' : 'transparent',
                color: active ? '#111827' : '#6b7280',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: active ? '600' : '500',
                fontSize: '0.9rem',
                boxShadow: active ? '0 1px 2px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s'
            }}
        >
            {label}
        </button>
    );
}

function AddItemForm({ type, onAdd, projects }) {
    const [title, setTitle] = useState('');
    const [total, setTotal] = useState('');
    const [linkedId, setLinkedId] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!title) return;
        onAdd(type, title, parseInt(total) || 100, linkedId || null);
        setTitle('');
        setTotal('');
        setLinkedId('');
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '10px', alignItems: 'center', background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', border: '1px solid #e5e7eb' }}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#374151' }}>Title</label>
                <input
                    placeholder={`e.g. ${type === 'textbook' ? 'Deep Learning Book' : 'Research Algorithm'}`}
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    style={{ padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db', width: '100%' }}
                    autoFocus
                />
            </div>

            {type === 'textbook' && (
                <div style={{ width: '100px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#374151' }}>Pages</label>
                    <input
                        placeholder="Total"
                        type="number"
                        value={total}
                        onChange={e => setTotal(e.target.value)}
                        style={{ padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db', width: '100%' }}
                    />
                </div>
            )}

            <div style={{ maxWidth: '200px', flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: '#374151' }}>Link Project</label>
                <select
                    value={linkedId}
                    onChange={e => setLinkedId(e.target.value)}
                    style={{ padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db', width: '100%' }}
                >
                    <option value="">-- None --</option>
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button type="submit" style={{ padding: '9px 20px', background: '#10b981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', marginTop: '18px' }}>
                    Add
                </button>
            </div>
        </form>
    );
}

function ProgressCard({ item, onUpdate, onAddNote, onDelete, projects }) {
    const isBook = item.type === 'textbook';
    const percent = isBook ? Math.round((item.current / item.total) * 100) : item.current;

    const [note, setNote] = useState('');
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [showNotes, setShowNotes] = useState(false);

    const linkedProject = projects.find(p => p.id === item.linkedProjectId);

    return (
        <div style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1.5rem', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.05)', position: 'relative' }}>
            <button
                onClick={onDelete}
                style={{ position: 'absolute', top: '10px', right: '10px', color: '#e5e7eb', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', padding: '0 5px' }}
                onMouseEnter={e => e.target.style.color = '#ef4444'}
                onMouseLeave={e => e.target.style.color = '#e5e7eb'}
            >×</button>

            <div style={{ marginBottom: '1rem', paddingRight: '20px' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#111827', fontWeight: '600' }}>{item.title}</h3>
                {linkedProject && (
                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        🔗 {linkedProject.name}
                    </div>
                )}
            </div>

            <div style={{ marginBottom: '1.5rem', cursor: 'pointer' }} onClick={() => setIsUpdateModalOpen(true)} title="Click to update">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: isBook ? '#3b82f6' : '#10b981' }}>
                        {item.current}<span style={{ fontSize: '1rem', color: '#9ca3af', fontWeight: 'normal' }}>/{isBook ? item.total : '100%'}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: '#6b7280', background: '#f3f4f6', padding: '2px 8px', borderRadius: '10px' }}>
                        {percent}%
                    </div>
                </div>
                <div style={{ height: '6px', background: '#f3f4f6', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${percent}%`, height: '100%', background: isBook ? '#3b82f6' : '#10b981', transition: 'width 0.5s ease-out' }}></div>
                </div>
            </div>

            {/* Controls Footers */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', borderTop: '1px solid #f9fafb', paddingTop: '10px' }}>
                <button
                    onClick={() => setIsUpdateModalOpen(true)}
                    style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '500' }}
                >
                    ✏️ Update
                </button>

                <button
                    onClick={() => setShowNotes(!showNotes)}
                    style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '0.85rem' }}
                >
                    {showNotes ? 'Hide Notes' : `Notes (${item.notes.length})`}
                </button>
            </div>

            {/* Notes Section (Collapsible) */}
            {showNotes && (
                <div style={{ marginTop: '10px', background: '#f9fafb', padding: '10px', borderRadius: '8px', animation: 'fadeIn 0.2s' }}>
                    <div style={{ maxHeight: '150px', overflowY: 'auto', marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {item.notes.map(n => (
                            <div key={n.id} style={{ fontSize: '0.8rem', background: 'white', padding: '8px', borderRadius: '4px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                                {n.text}
                                <div style={{ fontSize: '0.7rem', color: '#d1d5db', marginTop: '4px', textAlign: 'right' }}>
                                    {new Date(n.date).toLocaleDateString()}
                                </div>
                            </div>
                        ))}
                        {item.notes.length === 0 && <span style={{ fontSize: '0.8rem', color: '#9ca3af', textAlign: 'center', display: 'block' }}>No notes yet.</span>}
                    </div>
                    <form onSubmit={(e) => { e.preventDefault(); if (note) { onAddNote(note); setNote(''); } }} style={{ display: 'flex', gap: '5px' }}>
                        <input
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            placeholder="Add a note..."
                            style={{ flex: 1, padding: '6px', fontSize: '0.8rem', borderRadius: '4px', border: '1px solid #d1d5db' }}
                        />
                        <button type="submit" style={{ padding: '6px 10px', fontSize: '0.8rem', background: '#4b5563', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>⮐</button>
                    </form>
                </div>
            )}

            {/* Update Modal */}
            {isUpdateModalOpen && (
                <UpdateProgressModal
                    current={item.current}
                    total={isBook ? item.total : 100}
                    type={item.type}
                    onSave={(val) => { onUpdate(val); setIsUpdateModalOpen(false); }}
                    onClose={() => setIsUpdateModalOpen(false)}
                />
            )}
        </div>
    );
}

function UpdateProgressModal({ current, total, type, onSave, onClose }) {
    const [val, setVal] = useState(current);

    return (
        <>
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 9999 }} onClick={onClose}></div>
            <div style={{
                position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                background: 'white', padding: '24px', borderRadius: '16px', width: '320px', zIndex: 10000,
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#111827' }}>Update Progress</h3>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.2rem', color: '#9ca3af' }}>×</button>
                </div>

                <p style={{ color: '#6b7280', fontSize: '0.9rem', marginBottom: '8px' }}>
                    {type === 'textbook' ? `Pages read out of ${total}` : 'Percentage completed'}
                </p>
                <div style={{ marginBottom: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', border: '2px solid #3b82f6', borderRadius: '8px', overflow: 'hidden' }}>
                        <input
                            type="number"
                            value={val}
                            onChange={e => setVal(parseInt(e.target.value) || 0)}
                            style={{ flex: 1, padding: '12px', fontSize: '1.5rem', border: 'none', outline: 'none', textAlign: 'center', fontWeight: 'bold', color: '#1f2937' }}
                            autoFocus
                        />
                        <div style={{ padding: '0 12px', color: '#9ca3af', background: '#f3f4f6', height: '100%', display: 'flex', alignItems: 'center', borderLeft: '1px solid #e5e7eb' }}>
                            {type === 'textbook' ? `/ ${total}` : '%'}
                        </div>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button onClick={onClose} style={{ flex: 1, padding: '12px', background: 'white', border: '1px solid #d1d5db', borderRadius: '8px', cursor: 'pointer', color: '#374151', fontWeight: '600' }}>Cancel</button>
                    <button onClick={() => onSave(val)} style={{ flex: 1, padding: '12px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.5)' }}>Save Update</button>
                </div>
            </div>
        </>
    );
}
