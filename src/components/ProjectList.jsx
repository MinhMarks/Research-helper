import { useState } from 'react';
import { AchievementsSection } from './AchievementsSection';

export function ProjectList({ projects, logs, stats, achievements, onManageAchievements, onManageList, onSelectProject, onAddProject }) {
    const [isCreating, setIsCreating] = useState(false);
    const [newName, setNewName] = useState('');
    const [newDesc, setNewDesc] = useState('');

    // Aggregate all pending todos
    const allPendingTodos = projects.flatMap(p =>
        (p.todos || [])
            .filter(t => !t.done && !t.deletedAt)
            .map(t => ({ ...t, projectName: p.name, projectId: p.id }))
    ).sort((a, b) => a.id.localeCompare(b.id)); // Stable sort by ID (creation order roughly)

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!newName.trim()) return;
        onAddProject(newName, newDesc);
        setIsCreating(false);
        setNewName('');
        setNewDesc('');
    };

    const toggleTodo = (projectId, id, currentDone) => {
        onManageList(projectId, 'todos', 'update', { id, updates: { done: !currentDone } });
    };

    return (
        <div className="animate-fade-in">
            {/* Dashboard Summary Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                <div className="card" style={{ display: 'flex', alignItems: 'center', padding: '1.25rem' }}>
                    <div style={{ fontSize: '2rem', marginRight: '1rem' }}>🔥</div>
                    <div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'hsl(var(--color-text-primary))' }}>
                            {stats?.streak || 0}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))' }}>Day Streak</div>
                    </div>
                </div>
                <div className="card" style={{ display: 'flex', alignItems: 'center', padding: '1.25rem' }}>
                    <div style={{ fontSize: '2rem', marginRight: '1rem' }}>📂</div>
                    <div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'hsl(var(--color-text-primary))' }}>
                            {projects.length}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))' }}>Active Projects</div>
                    </div>
                </div>
                <div className="card" style={{ display: 'flex', alignItems: 'center', padding: '1.25rem' }}>
                    <div style={{ fontSize: '2rem', marginRight: '1rem' }}>📝</div>
                    <div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'hsl(var(--color-text-primary))' }}>
                            {logs?.length || 0}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))' }}>Total Logs</div>
                    </div>
                </div>
                <div className="card" style={{ display: 'flex', alignItems: 'center', padding: '1.25rem' }}>
                    <div style={{ fontSize: '2rem', marginRight: '1rem' }}>🚀</div>
                    <div>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'hsl(var(--color-text-primary))' }}>
                            {stats?.totalCoded || 0}h
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))' }}>Coding Hours</div>
                    </div>
                </div>
            </div>

            {/* Achievements Section */}
            <AchievementsSection
                achievements={achievements || []}
                onManageAchievements={onManageAchievements}
            />

            {/* Pending Tasks Section */}
            {allPendingTodos.length > 0 && (
                <div style={{ marginBottom: '3rem' }}>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        📝 Priority Checklist
                    </h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
                        {allPendingTodos.map(todo => (
                            <div key={todo.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', borderLeft: '4px solid hsl(var(--color-primary))' }}>
                                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                                    <input
                                        type="checkbox"
                                        checked={todo.done}
                                        onChange={() => toggleTodo(todo.projectId, todo.id, todo.done)}
                                        style={{ marginTop: '0.3rem', transform: 'scale(1.2)', cursor: 'pointer' }}
                                    />
                                    <span style={{ fontSize: '1rem', lineHeight: '1.4' }}>{todo.text}</span>
                                </div>
                                <div
                                    onClick={() => onSelectProject(todo.projectId)}
                                    style={{
                                        alignSelf: 'flex-end',
                                        fontSize: '0.75rem',
                                        color: 'hsl(var(--color-text-secondary))',
                                        background: 'hsl(var(--color-bg-secondary))',
                                        padding: '2px 8px',
                                        borderRadius: '12px',
                                        cursor: 'pointer'
                                    }}
                                    title="Go to Project"
                                >
                                    {todo.projectName} ↗
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2>My Research Projects</h2>
                <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
                    + New Project
                </button>
            </div>

            {isCreating && (
                <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid hsl(var(--color-accent))' }}>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <h3>Create New Project</h3>
                            <input
                                autoFocus
                                className="input"
                                placeholder="Project Name (e.g. 'Neural Network Analysis')"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                            />
                            <textarea
                                className="input"
                                placeholder="Brief description..."
                                value={newDesc}
                                onChange={(e) => setNewDesc(e.target.value)}
                                rows={3}
                            />
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button type="submit" className="btn btn-primary">Create Project</button>
                                <button type="button" className="btn"
                                    style={{ background: 'transparent' }}
                                    onClick={() => setIsCreating(false)}>
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            )}

            {projects.length === 0 && !isCreating ? (
                <div style={{ textAlign: 'center', padding: '4rem 0', color: 'hsl(var(--color-text-secondary))' }}>
                    <p>No projects yet. Start by creating one!</p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', marginBottom: '4rem' }}>
                    {projects.map(project => (
                        <div key={project.id} className="card"
                            style={{ cursor: 'pointer', transition: 'transform 0.2s', position: 'relative' }}
                            onClick={() => onSelectProject(project.id)}
                            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
                            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            <h3 style={{ marginBottom: '0.5rem', color: 'hsl(var(--color-accent))' }}>{project.name}</h3>
                            <p style={{ color: 'hsl(var(--color-text-secondary))', marginBottom: '1rem', fontSize: '0.9rem' }}>
                                {project.description || "No description provided."}
                            </p>
                            <div style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', borderTop: '1px solid hsl(var(--color-border))', paddingTop: '0.75rem' }}>
                                Last activity: {new Date(project.lastActivity).toLocaleDateString()}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Recent Activity Feed */}
            {logs && logs.length > 0 && (
                <div style={{ paddingTop: '2rem', borderTop: '1px solid hsl(var(--color-border))' }}>
                    <h2 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>⏱</span> Recent Activity (All Projects)
                    </h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {logs
                            .filter(l => !l.deletedAt)
                            .sort((a, b) => b.timestamp - a.timestamp)
                            .slice(0, 10) // Show top 10
                            .map(log => {
                                const project = projects.find(p => p.id === log.projectId);
                                return (
                                    <div key={log.id} className="card" style={{ padding: '1rem', display: 'grid', gridTemplateColumns: '200px 1fr', gap: '1rem' }}>
                                        <div style={{ borderRight: '1px solid hsl(var(--color-border))', paddingRight: '1rem' }}>
                                            <div
                                                onClick={() => project && onSelectProject(project.id)}
                                                style={{
                                                    fontWeight: 600, color: 'hsl(var(--color-accent))',
                                                    cursor: project ? 'pointer' : 'default',
                                                    marginBottom: '0.25rem',
                                                    display: 'block'
                                                }}
                                            >
                                                {project ? project.name : 'Unknown Project'}
                                            </div>
                                            <div style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>
                                                {new Date(log.timestamp).toLocaleDateString()}
                                                <br />
                                                {new Date(log.timestamp).toLocaleTimeString()}
                                            </div>
                                        </div>
                                        <div style={{ overflow: 'hidden' }}>
                                            <div style={{
                                                fontSize: '0.9rem', color: 'hsl(var(--color-text-primary))',
                                                whiteSpace: 'pre-wrap', maxHeight: '100px', overflow: 'hidden',
                                                textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical'
                                            }}>
                                                {log.content}
                                            </div>
                                            {(log.images?.length > 0) && (
                                                <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>
                                                    📷 {log.images.length} image(s)
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                    </div>
                </div>
            )}
        </div>
    );
}
