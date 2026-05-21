import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const SECTIONS = [
    { id: 'abstract', label: 'Abstract & Intro', placeholder: "# Abstract\nWrite a brief summary of your research here..." },
    { id: 'methodology', label: 'Methodology', placeholder: "# Methodology\nDescribe your approach, architecture, and algorithms here..." },
    { id: 'experiments', label: 'Experiments & Results', placeholder: "# Experiments\nDetail your experimental setup, baselines, and results here...\n\n| Metric | Baseline | Proposed |\n|---|---|---|\n| Accuracy | 85% | 89% |" },
    { id: 'conclusion', label: 'Conclusion', placeholder: "# Conclusion\nSummarize findings, limitations, and future work here..." }
];

export function ProjectResults({ project, onUpdateProjectMeta }) {
    const initialResults = project.results || {
        abstract: '',
        methodology: '',
        experiments: project.resultsMarkdown || '',
        conclusion: ''
    };

    const [results, setResults] = useState(initialResults);
    const [activeTab, setActiveTab] = useState('abstract');
    const [isSaving, setIsSaving] = useState(false);
    const [saveTimeout, setSaveTimeout] = useState(null);

    const handleChange = (e) => {
        const val = e.target.value;
        const newResults = { ...results, [activeTab]: val };
        setResults(newResults);
        setIsSaving(true);

        if (saveTimeout) clearTimeout(saveTimeout);

        const timeout = setTimeout(() => {
            onUpdateProjectMeta(project.id, { results: newResults });
            setIsSaving(false);
        }, 1000); // 1s debounce

        setSaveTimeout(timeout);
    };

    useEffect(() => {
        return () => {
            if (saveTimeout) clearTimeout(saveTimeout);
        };
    }, [saveTimeout]);

    const activeContent = results[activeTab] || '';
    const activePlaceholder = SECTIONS.find(s => s.id === activeTab).placeholder;

    return (
        <div className="animate-fade-in" style={{ height: 'calc(100vh - 250px)', minHeight: '500px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <div>
                    <h2 style={{ margin: '0 0 0.5rem 0', color: 'hsl(var(--color-text-primary))' }}>Academic Draft & Results</h2>
                    <p style={{ color: 'hsl(var(--color-text-secondary))', margin: 0 }}>
                        Structure your findings into standard paper sections. This helps the AI summarize your work effectively.
                    </p>
                </div>
                <div>
                    {isSaving ? (
                        <span style={{ color: 'hsl(var(--color-accent))', fontSize: '0.9rem' }}>Saving...</span>
                    ) : (
                        <span style={{ color: 'hsl(160, 84%, 39%)', fontSize: '0.9rem' }}>✓ Saved</span>
                    )}
                </div>
            </div>

            {/* Sub-tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', borderBottom: '1px solid hsl(var(--color-border))', paddingBottom: '0.5rem', overflowX: 'auto' }}>
                {SECTIONS.map(section => (
                    <button
                        key={section.id}
                        onClick={() => setActiveTab(section.id)}
                        style={{
                            padding: '0.5rem 1rem',
                            background: activeTab === section.id ? 'hsl(var(--color-accent))' : 'transparent',
                            color: activeTab === section.id ? 'white' : 'hsl(var(--color-text-secondary))',
                            border: '1px solid',
                            borderColor: activeTab === section.id ? 'hsl(var(--color-accent))' : 'hsl(var(--color-border))',
                            borderRadius: '16px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: activeTab === section.id ? 600 : 400,
                            transition: 'all 0.2s',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        {section.label}
                    </button>
                ))}
            </div>

            {/* Split Pane */}
            <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1px', background: 'hsl(var(--color-border))', border: '1px solid hsl(var(--color-border))', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>

                {/* Left: Editor */}
                <div style={{ background: 'hsl(var(--color-bg-card))', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '0.5rem 1rem', background: 'hsl(var(--color-bg-main))', borderBottom: '1px solid hsl(var(--color-border))', fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', fontWeight: 600, textTransform: 'uppercase' }}>
                        ✍️ {SECTIONS.find(s => s.id === activeTab).label} (Markdown)
                    </div>
                    <textarea
                        style={{
                            flex: 1, border: 'none', background: 'transparent', padding: '1.5rem',
                            color: 'hsl(var(--color-text-primary))', fontFamily: '"Fira Code", monospace', fontSize: '0.9rem',
                            resize: 'none', outline: 'none', lineHeight: 1.6
                        }}
                        value={activeContent}
                        onChange={handleChange}
                        placeholder={activePlaceholder}
                    />
                </div>

                {/* Right: Preview */}
                <div style={{ background: 'hsl(var(--color-bg-card))', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '0.5rem 1rem', background: 'hsl(var(--color-bg-main))', borderBottom: '1px solid hsl(var(--color-border))', fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', fontWeight: 600, textTransform: 'uppercase' }}>
                        👁️ Preview
                    </div>
                    <div className="markdown-content" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto', background: 'hsl(var(--color-bg-main))' }}>
                        {activeContent ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {activeContent}
                            </ReactMarkdown>
                        ) : (
                            <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', color: 'hsl(var(--color-text-secondary))', opacity: 0.5 }}>
                                Preview will appear here...
                            </div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}
