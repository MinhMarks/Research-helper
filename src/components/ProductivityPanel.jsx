import { useState } from 'react';

export function ProductivityPanel({ project, onManageList }) {
    const [activeTab, setActiveTab] = useState('todos'); // 'todos' | 'ideas'
    const [newItem, setNewItem] = useState('');

    const todos = project.todos || [];
    const ideas = project.ideas || [];

    const handleAdd = (e) => {
        e.preventDefault();
        if (!newItem.trim()) return;

        if (activeTab === 'todos') {
            onManageList(project.id, 'todos', 'add', { text: newItem, done: false });
        } else {
            onManageList(project.id, 'ideas', 'add', { text: newItem });
        }
        setNewItem('');
    };

    const toggleTodo = (todo) => {
        onManageList(project.id, 'todos', 'update', { id: todo.id, updates: { done: !todo.done } });
    };

    const deleteItem = (id) => {
        onManageList(project.id, activeTab, 'delete', { id });
    };

    return (
        <div className="card" style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', borderBottom: '1px solid hsl(var(--color-border))', marginBottom: '1rem' }}>
                <button
                    onClick={() => setActiveTab('todos')}
                    style={{
                        flex: 1, padding: '0.75rem', border: 'none', background: 'none', cursor: 'pointer',
                        borderBottom: activeTab === 'todos' ? '2px solid hsl(var(--color-accent))' : 'none',
                        fontWeight: activeTab === 'todos' ? 'bold' : 'normal',
                        color: activeTab === 'todos' ? 'hsl(var(--color-accent))' : 'inherit'
                    }}
                >
                    Checklist ✅
                </button>
                <button
                    onClick={() => setActiveTab('ideas')}
                    style={{
                        flex: 1, padding: '0.75rem', border: 'none', background: 'none', cursor: 'pointer',
                        borderBottom: activeTab === 'ideas' ? '2px solid hsl(var(--color-accent))' : 'none',
                        fontWeight: activeTab === 'ideas' ? 'bold' : 'normal',
                        color: activeTab === 'ideas' ? 'hsl(var(--color-accent))' : 'inherit'
                    }}
                >
                    Ideas 💡
                </button>
            </div>

            <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <input
                    className="input"
                    placeholder={activeTab === 'todos' ? "Add a task..." : "Jot down an idea..."}
                    value={newItem}
                    onChange={e => setNewItem(e.target.value)}
                    style={{ flex: 1, padding: '0.4rem', fontSize: '0.9rem' }}
                />
                <button type="submit" className="btn btn-primary" style={{ fontSize: '1.2rem', padding: '0 0.8rem' }}>+</button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                {activeTab === 'todos' && (
                    <>
                        {todos.length === 0 && <p style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))', textAlign: 'center' }}>No tasks yet.</p>}
                        {todos.map(todo => (
                            <div key={todo.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                                <input
                                    type="checkbox"
                                    checked={todo.done}
                                    onChange={() => toggleTodo(todo)}
                                    style={{ marginTop: '0.3rem', cursor: 'pointer' }}
                                />
                                <span style={{
                                    fontSize: '0.9rem', flex: 1, wordBreak: 'break-word',
                                    textDecoration: todo.done ? 'line-through' : 'none',
                                    color: todo.done ? 'hsl(var(--color-text-secondary))' : 'inherit'
                                }}>
                                    {todo.text}
                                </span>
                                <button
                                    onClick={() => deleteItem(todo.id)}
                                    style={{ border: 'none', background: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer' }}
                                >×</button>
                            </div>
                        ))}
                    </>
                )}

                {activeTab === 'ideas' && (
                    <>
                        {ideas.length === 0 && <p style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))', textAlign: 'center' }}>No ideas yet.</p>}
                        {ideas.map(idea => (
                            <div key={idea.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.5rem', background: 'hsl(var(--color-bg-main))', borderRadius: '4px' }}>
                                <span style={{ fontSize: '1.2rem', lineHeight: 1 }}>💡</span>
                                <span style={{ fontSize: '0.9rem', flex: 1, wordBreak: 'break-word' }}>{idea.text}</span>
                                <button
                                    onClick={() => deleteItem(idea.id)}
                                    style={{ border: 'none', background: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer' }}
                                >×</button>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}
