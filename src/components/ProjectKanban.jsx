import { useState, useEffect } from 'react';

// Extract hashtags like #bug, #feature into badges
const parseHashtags = (text) => {
    const parts = text.split(/(#\w+)/g);
    return parts.map((part, i) => {
        if (part.startsWith('#')) {
            return (
                <span key={i} style={{
                    background: 'hsl(var(--color-accent) / 0.1)', color: 'hsl(var(--color-accent))',
                    padding: '2px 6px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600,
                    marginRight: '2px'
                }}>
                    {part}
                </span>
            );
        }
        return part;
    });
};

export function ProjectKanban({ project, onManageList }) {
    const [tasks, setTasks] = useState([]);
    const [newTaskText, setNewTaskText] = useState('');
    const [draggedItem, setDraggedItem] = useState(null);

    // Load active tasks, auto-migrate legacy 'done' boolean to 'status' string
    useEffect(() => {
        const activeTodos = (project.todos || []).filter(t => !t.deletedAt).map(t => {
            if (!t.status) {
                return { ...t, status: t.done ? 'done' : 'todo' };
            }
            return t;
        });
        setTasks(activeTodos);
    }, [project.todos]);

    const handleAddTask = (e) => {
        e.preventDefault();
        if (!newTaskText.trim()) return;

        // Ensure new tasks have status 'todo'
        const newTask = { id: crypto.randomUUID(), text: newTaskText.trim(), status: 'todo' };
        onManageList(project.id, 'todos', 'add', newTask);
        setNewTaskText('');
    };

    const handleDelete = (id) => {
        onManageList(project.id, 'todos', 'delete', id);
    };

    // --- HTML5 Drag and Drop Handlers ---
    const handleDragStart = (e, task) => {
        setDraggedItem(task);
        e.dataTransfer.effectAllowed = 'move';
        // Optional: set a transparent drag image or styled ghost
        setTimeout(() => { e.target.style.opacity = '0.5'; }, 0);
    };

    const handleDragEnd = (e) => {
        e.target.style.opacity = '1';
        setDraggedItem(null);
    };

    const handleDragOver = (e) => {
        e.preventDefault(); // necessary to allow dropping
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDrop = (e, targetStatus) => {
        e.preventDefault();
        if (!draggedItem || draggedItem.status === targetStatus) return;

        // Optimistically update UI
        const updatedTasks = tasks.map(t =>
            t.id === draggedItem.id ? { ...t, status: targetStatus, done: targetStatus === 'done' } : t
        );
        setTasks(updatedTasks);

        // Persist to backend
        // We simulate 'update' by sending the modified object if the backend supports it,
        // but since useProjects uses 'update' we can pass the whole modified task
        onManageList(project.id, 'todos', 'update', { ...draggedItem, status: targetStatus, done: targetStatus === 'done' });
    };

    const columns = [
        { id: 'todo', title: 'To Do', color: '#64748b' },
        { id: 'in-progress', title: 'In Progress', color: '#f59e0b' },
        { id: 'done', title: 'Done', color: '#10b981' }
    ];

    return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '1.5rem' }}>
                <h2 style={{ margin: '0 0 0.5rem 0', color: 'hsl(var(--color-text-primary))' }}>Task Kanban</h2>
                <p style={{ color: 'hsl(var(--color-text-secondary))', margin: 0 }}>
                    Drag and drop items to update their status. Use <code style={{ color: 'hsl(var(--color-accent))' }}>#tag</code> anywhere in the task text to auto-generate badges.
                </p>
                <form onSubmit={handleAddTask} style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                    <input
                        className="input"
                        style={{ maxWidth: '400px' }}
                        placeholder="Add new task (e.g., Write intro #writing)"
                        value={newTaskText}
                        onChange={e => setNewTaskText(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary">Add Task</button>
                </form>
            </div>

            <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem', minHeight: 0 }}>
                {columns.map(col => {
                    const colTasks = tasks.filter(t => t.status === col.id);
                    return (
                        <div
                            key={col.id}
                            style={{
                                display: 'flex', flexDirection: 'column',
                                background: 'hsl(var(--color-bg-main))',
                                border: '1px solid hsl(var(--color-border))',
                                borderRadius: 'var(--radius-lg)',
                                padding: '1rem',
                                opacity: draggedItem && draggedItem.status !== col.id ? 0.9 : 1
                            }}
                            onDragOver={handleDragOver}
                            onDrop={(e) => handleDrop(e, col.id)}
                        >
                            <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', color: col.color }}>
                                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: col.color }} />
                                {col.title} <span style={{ color: 'hsl(var(--color-text-secondary))', fontSize: '0.8rem', marginLeft: 'auto' }}>{colTasks.length}</span>
                            </h3>

                            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.2rem' }}>
                                {colTasks.map(task => (
                                    <div
                                        key={task.id}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, task)}
                                        onDragEnd={handleDragEnd}
                                        style={{
                                            background: 'hsl(var(--color-bg-card))',
                                            padding: '1rem',
                                            borderRadius: 'var(--radius-md)',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                                            border: '1px solid hsl(var(--color-border))',
                                            cursor: 'grab',
                                            position: 'relative',
                                            transition: 'transform 0.2s, box-shadow 0.2s',
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
                                    >
                                        <button
                                            onClick={() => handleDelete(task.id)}
                                            style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', border: 'none', background: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer', opacity: 0.5 }}
                                            title="Delete"
                                        >×</button>
                                        <div style={{ fontSize: '0.95rem', color: 'hsl(var(--color-text-primary))', lineHeight: 1.4, paddingRight: '1rem' }}>
                                            {parseHashtags(task.text)}
                                        </div>
                                    </div>
                                ))}
                                {colTasks.length === 0 && (
                                    <div style={{
                                        height: '100px', display: 'flex', justifyContent: 'center', alignItems: 'center',
                                        border: '2px dashed hsl(var(--color-border))', borderRadius: 'var(--radius-md)',
                                        color: 'hsl(var(--color-text-secondary))', fontSize: '0.9rem'
                                    }}>
                                        Drop here
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
