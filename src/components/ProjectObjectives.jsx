import { useState, useEffect } from 'react';

export function ProjectObjectives({ project, onUpdateProjectMeta }) {
    // Local state for auto-save typing experience
    const initialObj = project.objectives || { problemStatement: '', researchQuestions: [], hypotheses: [] };
    const [problemStatement, setProblemStatement] = useState(initialObj.problemStatement || '');

    // Lists
    const [rQs, setRQs] = useState(initialObj.researchQuestions || []);
    const [hypotheses, setHypotheses] = useState(initialObj.hypotheses || []);

    const [newRQ, setNewRQ] = useState('');
    const [newHypo, setNewHypo] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // Sync from prop changes if needed (e.g. initial load)
    useEffect(() => {
        if (project.objectives) {
            setProblemStatement(project.objectives.problemStatement || '');
            setRQs(project.objectives.researchQuestions || []);
            setHypotheses(project.objectives.hypotheses || []);
        }
    }, [project.id]);

    const saveChanges = (updates) => {
        setIsSaving(true);
        const newObjectives = {
            problemStatement,
            researchQuestions: rQs,
            hypotheses,
            ...updates
        };
        onUpdateProjectMeta(project.id, { objectives: newObjectives });
        setTimeout(() => setIsSaving(false), 500); // Visual feedback
    };

    const handleBlur = () => {
        saveChanges();
    };

    const addRQ = (e) => {
        e.preventDefault();
        if (!newRQ.trim()) return;
        const updated = [...rQs, { id: crypto.randomUUID(), text: newRQ.trim() }];
        setRQs(updated);
        setNewRQ('');
        saveChanges({ researchQuestions: updated });
    };

    const deleteRQ = (id) => {
        const updated = rQs.filter(rq => rq.id !== id);
        setRQs(updated);
        saveChanges({ researchQuestions: updated });
    };

    const addHypo = (e) => {
        e.preventDefault();
        if (!newHypo.trim()) return;
        const updated = [...hypotheses, { id: crypto.randomUUID(), text: newHypo.trim() }];
        setHypotheses(updated);
        setNewHypo('');
        saveChanges({ hypotheses: updated });
    };

    const deleteHypo = (id) => {
        const updated = hypotheses.filter(h => h.id !== id);
        setHypotheses(updated);
        saveChanges({ hypotheses: updated });
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '2rem', paddingBottom: '2rem' }}>

            {/* Context & Problem Statement */}
            <div className="card" style={{ borderLeft: '4px solid hsl(var(--color-accent))' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'hsl(var(--color-text-primary))' }}>Problem Statement & Context</h2>
                    {isSaving && <span style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Saving...</span>}
                </div>
                <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))', marginBottom: '1rem' }}>
                    Define the exact problem you are trying to solve, why it's important, and the current limitations (Gap) of existing methods.
                </p>
                <textarea
                    className="input"
                    value={problemStatement}
                    onChange={(e) => setProblemStatement(e.target.value)}
                    onBlur={handleBlur}
                    placeholder="e.g., Current Visual Place Recognition models struggle with extreme viewpoint changes. Existing solutions like NetVLAD are computationally expensive..."
                    rows={6}
                    style={{ resize: 'vertical' }}
                />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '2rem' }}>
                {/* Research Questions */}
                <div className="card" style={{ borderLeft: '4px solid #8b5cf6' }}>
                    <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.2rem', color: 'hsl(var(--color-text-primary))' }}>Research Questions (RQs)</h2>
                    <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))', marginBottom: '1rem' }}>
                        What specific questions must this paper answer to be accepted?
                    </p>

                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {rQs.map((rq, idx) => (
                            <li key={rq.id} style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                                background: 'hsl(var(--color-bg-main))', padding: '0.75rem', borderRadius: 'var(--radius-md)',
                                border: '1px solid hsl(var(--color-border))'
                            }}>
                                <span style={{ flex: 1, fontSize: '0.95rem', lineHeight: 1.4 }}>
                                    <strong style={{ color: '#8b5cf6', marginRight: '0.5rem' }}>RQ{idx + 1}:</strong>
                                    {rq.text}
                                </span>
                                <button onClick={() => deleteRQ(rq.id)} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer', padding: '0 0.5rem', opacity: 0.7 }}>×</button>
                            </li>
                        ))}
                        {rQs.length === 0 && <li style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))', fontStyle: 'italic' }}>No research questions defined yet.</li>}
                    </ul>

                    <form onSubmit={addRQ} style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                            className="input"
                            style={{ flex: 1 }}
                            placeholder="Add a new RQ..."
                            value={newRQ}
                            onChange={(e) => setNewRQ(e.target.value)}
                        />
                        <button type="submit" className="btn btn-secondary">Add</button>
                    </form>
                </div>

                {/* Hypotheses */}
                <div className="card" style={{ borderLeft: '4px solid #10b981' }}>
                    <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.2rem', color: 'hsl(var(--color-text-primary))' }}>Hypotheses</h2>
                    <p style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))', marginBottom: '1rem' }}>
                        What are your educated guesses going into these experiments?
                    </p>

                    <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {hypotheses.map((h, idx) => (
                            <li key={h.id} style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                                background: 'hsl(var(--color-bg-main))', padding: '0.75rem', borderRadius: 'var(--radius-md)',
                                border: '1px solid hsl(var(--color-border))'
                            }}>
                                <span style={{ flex: 1, fontSize: '0.95rem', lineHeight: 1.4 }}>
                                    <strong style={{ color: '#10b981', marginRight: '0.5rem' }}>H{idx + 1}:</strong>
                                    {h.text}
                                </span>
                                <button onClick={() => deleteHypo(h.id)} style={{ background: 'none', border: 'none', color: 'red', cursor: 'pointer', padding: '0 0.5rem', opacity: 0.7 }}>×</button>
                            </li>
                        ))}
                        {hypotheses.length === 0 && <li style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))', fontStyle: 'italic' }}>No hypotheses defined yet.</li>}
                    </ul>

                    <form onSubmit={addHypo} style={{ display: 'flex', gap: '0.5rem' }}>
                        <input
                            className="input"
                            style={{ flex: 1 }}
                            placeholder="Add a new hypothesis..."
                            value={newHypo}
                            onChange={(e) => setNewHypo(e.target.value)}
                        />
                        <button type="submit" className="btn btn-secondary">Add</button>
                    </form>
                </div>
            </div>

        </div>
    );
}
