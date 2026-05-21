import { useState, useMemo } from 'react';

const QUOTES = [
    { text: "Research is seeing what everybody else has seen and thinking what nobody else has thought.", author: "Albert Szent-Györgyi" },
    { text: "The best way to predict the future is to invent it.", author: "Alan Kay" },
    { text: "It always seems impossible until it is done.", author: "Nelson Mandela" },
    { text: "Computer science is no more about computers than astronomy is about telescopes.", author: "Edsger W. Dijkstra" },
    { text: "Success is not final, failure is not fatal: It is the courage to continue that counts.", author: "Winston Churchill" },
    { text: "A ship in harbor is safe, but that is not what ships are built for.", author: "John A. Shedd" },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { text: "Science is not only a disciple of reason but, also, one of romance and passion.", author: "Stephen Hawking" },
    { text: "Dream big. Start small. But most of all, start.", author: "Simon Sinek" },
    { text: "Your time is limited, so don't waste it living someone else's life.", author: "Steve Jobs" }
];

const TROPHY_ICON = "🏆";
const PAPER_ICON = "📄";
const AWARD_ICON = "🥇";
const STAR_ICON = "⭐";
const GRAD_ICON = "🎓";

export function AchievementsSection({ achievements, onManageAchievements }) {
    const [isEditing, setIsEditing] = useState(false);

    // Form State
    const [title, setTitle] = useState('');
    const [date, setDate] = useState('');
    const [type, setType] = useState('Milestone');
    const [description, setDescription] = useState('');
    const [url, setUrl] = useState('');
    const [editId, setEditId] = useState(null);

    // Daily Quote Logic
    const dailyQuote = useMemo(() => {
        const dayIndex = Math.floor(Date.now() / 86400000);
        return QUOTES[dayIndex % QUOTES.length];
    }, []);

    const sortedAchievements = [...achievements].sort((a, b) => new Date(b.date) - new Date(a.date));

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!title.trim()) return;

        const action = editId ? 'update' : 'add';
        const data = { title, date, type, description, url, id: editId };

        onManageAchievements(action, data);
        resetForm();
    };

    const resetForm = () => {
        setTitle('');
        setDate('');
        setType('Milestone');
        setDescription('');
        setUrl('');
        setEditId(null);
        setIsEditing(false);
    };

    const handleEdit = (item) => {
        setEditId(item.id);
        setTitle(item.title);
        setDate(item.date);
        setType(item.type);
        setDescription(item.description);
        setUrl(item.url);
        setIsEditing(true);
    };

    const handleDelete = (id) => {
        if (confirm('Delete this achievement?')) {
            onManageAchievements('delete', { id });
        }
    };

    const getIcon = (t) => {
        switch (t) {
            case 'Paper': return PAPER_ICON;
            case 'Award': return AWARD_ICON;
            case 'Graduation': return GRAD_ICON;
            default: return STAR_ICON;
        }
    };

    return (
        <div style={{ marginBottom: '3rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                    {TROPHY_ICON} Achievements Board
                </h2>
                <button
                    onClick={() => { setIsEditing(!isEditing); if (isEditing) resetForm(); }}
                    className="btn"
                    style={{ background: 'transparent', color: 'hsl(var(--color-primary))' }}
                >
                    {isEditing ? 'Cancel' : '+ Add Achievement'}
                </button>
            </div>

            {isEditing && (
                <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid hsl(var(--color-accent))' }}>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 600 }}>Title</label>
                                <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Published in Nature" required />
                            </div>
                            <div style={{ width: '150px' }}>
                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 600 }}>Date</label>
                                <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} required />
                            </div>
                            <div style={{ width: '150px' }}>
                                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 600 }}>Type</label>
                                <select className="input" value={type} onChange={e => setType(e.target.value)}>
                                    <option value="Milestone">Milestone</option>
                                    <option value="Paper">Paper</option>
                                    <option value="Award">Award</option>
                                    <option value="Graduation">Graduation</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 600 }}>Description</label>
                            <textarea className="input" value={description} onChange={e => setDescription(e.target.value)} rows={2} placeholder="Optional details..." />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 600 }}>URL</label>
                            <input className="input" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://..." />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <button type="submit" className="btn btn-primary">{editId ? 'Update' : 'Save'}</button>
                        </div>
                    </form>
                </div>
            )}

            {achievements.length === 0 ? (
                <div className="card" style={{
                    padding: '2rem',
                    textAlign: 'center',
                    backgroundColor: 'hsl(var(--color-bg-card))',
                    border: '1px dashed hsl(var(--color-border))'
                }}>
                    <p style={{ fontStyle: 'italic', fontSize: '1.2rem', color: 'hsl(var(--color-text-primary))', marginBottom: '1rem' }}>
                        "{dailyQuote.text}"
                    </p>
                    <p style={{ color: 'hsl(var(--color-text-secondary))', fontWeight: 600 }}>
                        — {dailyQuote.author}
                    </p>
                    <div style={{ marginTop: '1.5rem', fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>
                        No achievements yet? <br /> Every big journey begins with small steps. Add your first milestone!
                    </div>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                    {sortedAchievements.map(item => (
                        <div key={item.id} className="card" style={{ position: 'relative' }}>
                            <div style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', display: 'flex', gap: '0.25rem' }}>
                                <button onClick={() => handleEdit(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', opacity: 0.5 }}>✏️</button>
                                <button onClick={() => handleDelete(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', opacity: 0.5 }}>×</button>
                            </div>
                            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{getIcon(item.type)}</div>
                            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.25rem', color: 'hsl(var(--color-text-primary))' }}>{item.title}</h3>
                            <div style={{ fontSize: '0.85rem', color: 'hsl(var(--color-text-secondary))', marginBottom: '0.75rem' }}>
                                {new Date(item.date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                            </div>
                            {item.description && <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-primary))', marginBottom: '0.5rem' }}>{item.description}</p>}
                            {item.url && (
                                <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', color: 'hsl(var(--color-primary))', textDecoration: 'none' }}>
                                    View Link ↗
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
