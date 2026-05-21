import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function GeneralLogModal({ notes, onManageNotes, onClose }) {
    const [title, setTitle] = useState('');
    const [entry, setEntry] = useState('');

    // Editing State
    const [editingId, setEditingId] = useState(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!entry.trim() && !title.trim()) return;
        onManageNotes('add', { title, content: entry });
        setTitle('');
        setEntry('');
    };

    const startEditing = (note) => {
        setEditingId(note.id);
        setEditTitle(note.title || '');
        setEditContent(note.content || '');
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditTitle('');
        setEditContent('');
    };

    const saveEdit = () => {
        if (!editContent.trim() && !editTitle.trim()) return;
        onManageNotes('update', { id: editingId, title: editTitle, content: editContent });
        cancelEditing();
    };

    return (
        <div className="modal-backdrop">
            <div className="card" style={{ width: '800px', maxWidth: '95%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid hsl(var(--color-border))', paddingBottom: '1rem' }}>
                    <h2 style={{ fontSize: '1.5rem', margin: 0 }}>📓 General Research Log</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '2rem', cursor: 'pointer', lineHeight: 1 }}>×</button>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem', marginBottom: '1.5rem' }}>
                    {notes.length === 0 ? (
                        <div style={{ textAlign: 'center', color: 'hsl(var(--color-text-secondary))', marginTop: '3rem' }}>
                            <p>No entries yet. Write down your general thoughts, realizations, or ideas here.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            {notes.map(note => (
                                <div key={note.id} style={{ background: 'hsl(var(--color-bg-main))', padding: '1.5rem', borderRadius: '8px', border: '1px solid hsl(var(--color-border))', position: 'relative' }}>

                                    {editingId === note.id ? (
                                        // Edit Mode
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                            <input
                                                className="input"
                                                value={editTitle}
                                                onChange={e => setEditTitle(e.target.value)}
                                                placeholder="Title"
                                                autoFocus
                                            />
                                            <textarea
                                                className="input"
                                                value={editContent}
                                                onChange={e => setEditContent(e.target.value)}
                                                rows={5}
                                                style={{ width: '100%', resize: 'vertical' }}
                                            />
                                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                                <button onClick={saveEdit} className="btn btn-primary">Save</button>
                                                <button onClick={cancelEditing} className="btn">Cancel</button>
                                            </div>
                                        </div>
                                    ) : (
                                        // View Mode
                                        <>
                                            <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', gap: '0.5rem' }}>
                                                <button
                                                    onClick={() => startEditing(note)}
                                                    style={{ color: 'hsl(var(--color-text-secondary))', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem' }}
                                                    title="Edit Note"
                                                >✏️</button>
                                                <button
                                                    onClick={() => confirm('Delete this note?') && onManageNotes('delete', { id: note.id })}
                                                    style={{ color: '#ff6b6b', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}
                                                    title="Delete Note"
                                                >×</button>
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', marginBottom: '0.5rem' }}>
                                                {new Date(note.timestamp).toLocaleString()}
                                            </div>
                                            {note.title && <h3 style={{ marginTop: 0, marginBottom: '0.5rem', color: 'hsl(var(--color-accent))' }}>{note.title}</h3>}
                                            <div className="markdown-content">
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{note.content}</ReactMarkdown>
                                            </div>
                                        </>
                                    )}

                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <form onSubmit={handleSubmit} style={{ borderTop: '1px solid hsl(var(--color-border))', paddingTop: '1.5rem' }}>
                    <input
                        className="input"
                        placeholder="Title (optional)"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        style={{ marginBottom: '0.5rem', fontWeight: 600 }}
                    />
                    <textarea
                        className="input"
                        placeholder="Write something... (Markdown supported)"
                        value={entry}
                        onChange={e => setEntry(e.target.value)}
                        rows={4}
                        style={{ width: '100%', resize: 'vertical', marginBottom: '1rem', fontFamily: 'inherit' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="btn btn-primary" style={{ padding: '0.8rem 2rem' }}>
                            Add Note
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
