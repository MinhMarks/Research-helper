import { useState } from 'react';
import { useToast } from './ToastContext';

const CATEGORY_COLORS = {
    'Baseline': '#64748b', // Slate
    'SOTA': '#f43f5e', // Rose
    'Dataset': '#10b981', // Emerald
    'Theory': '#8b5cf6', // Violet
};

export function ProjectReferences({ project, onManageList }) {
    const references = (project.references || []).filter(r => !r.deletedAt);

    // Form state
    const [isAdding, setIsAdding] = useState(false);
    const [fetchInput, setFetchInput] = useState('');
    const [isFetching, setIsFetching] = useState(false);
    const { info, success, error } = useToast();

    const [form, setForm] = useState({
        title: '',
        authors: '',
        year: new Date().getFullYear().toString(),
        venue: '',
        link: '',
        category: 'Baseline'
    });

    const handleFetchMetadata = async (e) => {
        e.preventDefault();
        const input = fetchInput.trim();
        if (!input) return;

        setIsFetching(true);
        info('Fetching metadata...');

        try {
            // Check if ArXiv
            if (input.includes('arxiv.org') || input.match(/^\d{4}\.\d{4,5}(v\d+)?$/)) {
                let id = input;
                if (input.includes('arxiv.org')) {
                    const match = input.match(/arxiv\.org\/(abs|pdf)\/([a-zA-Z0-9.\-]+)/);
                    if (match) {
                        id = match[2];
                        if (id.endsWith('.pdf')) id = id.slice(0, -4);
                    }
                }
                const res = await fetch(`/api/arxiv?id=${id}`);
                const text = await res.text();
                const parser = new DOMParser();
                const xml = parser.parseFromString(text, 'text/xml');
                const entry = xml.querySelector('entry');

                if (!entry) throw new Error('Paper not found on ArXiv');

                const title = entry.querySelector('title')?.textContent?.replace(/\s+/g, ' ').trim() || '';
                const authors = Array.from(entry.querySelectorAll('author name')).map(n => n.textContent).join(', ');
                const published = entry.querySelector('published')?.textContent || '';
                const year = published ? new Date(published).getFullYear().toString() : new Date().getFullYear().toString();

                setForm(prev => ({ ...prev, title, authors, year, venue: 'ArXiv', link: `https://arxiv.org/abs/${id}` }));
                success('Metadata fetched from ArXiv');
            }
            // Assume DOI
            else {
                let doi = input;
                if (input.includes('doi.org/')) {
                    doi = input.split('doi.org/')[1];
                }
                const res = await fetch(`https://api.crossref.org/works/${doi}`);
                if (!res.ok) throw new Error('Paper not found on Crossref');

                const data = await res.json();
                const item = data.message;

                const title = item.title?.[0] || '';
                const authors = item.author?.map(a => `${a.given ? a.given + ' ' : ''}${a.family || ''}`).join(', ') || '';
                const year = item.published?.['date-parts']?.[0]?.[0]?.toString() || new Date().getFullYear().toString();
                const venue = item['container-title']?.[0] || item.publisher || '';

                setForm(prev => ({ ...prev, title, authors, year, venue, link: `https://doi.org/${doi}` }));
                success('Metadata fetched from Crossref');
            }
        } catch (err) {
            console.error(err);
            error('Failed to fetch metadata. Please check the URL/DOI.');
        } finally {
            setIsFetching(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.title.trim()) return;

        const newRef = {
            id: crypto.randomUUID(),
            ...form,
            addedAt: Date.now()
        };

        onManageList(project.id, 'references', 'add', newRef);
        setForm({ ...form, title: '', authors: '', link: '' }); // reset some fields
        setIsAdding(false);
    };

    const handleExportBibtex = () => {
        if (references.length === 0) {
            info('No references to export');
            return;
        }

        let bibtexStr = '';
        references.forEach(ref => {
            const firstAuthor = ref.authors ? ref.authors.split(',')[0].split(' ').pop().toLowerCase() : 'unknown';
            const year = ref.year || 'year';
            const titleWord = ref.title ? ref.title.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '') : 'title';
            const citeKey = `${firstAuthor}${year}${titleWord}`;

            bibtexStr += `@misc{${citeKey},\n`;
            bibtexStr += `  title = {${ref.title}},\n`;
            if (ref.authors) bibtexStr += `  author = {${ref.authors.replace(/, /g, ' and ')}},\n`;
            if (ref.year) bibtexStr += `  year = {${ref.year}},\n`;
            if (ref.venue) bibtexStr += `  howpublished = {${ref.venue}},\n`;
            if (ref.link) bibtexStr += `  url = {${ref.link}}\n`;
            bibtexStr += `}\n\n`;
        });

        const blob = new Blob([bibtexStr], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `project_${project.name.replace(/\s+/g, '_')}_references.bib`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        success('Exported to BibTeX');
    };

    const handleDelete = (id) => {
        if (confirm('Remove this reference?')) {
            onManageList(project.id, 'references', 'delete', id);
        }
    };

    return (
        <div style={{ paddingBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <div>
                    <h2 style={{ margin: '0 0 0.5rem 0', color: 'hsl(var(--color-text-primary))' }}>Reference Library</h2>
                    <p style={{ color: 'hsl(var(--color-text-secondary))', margin: 0 }}>
                        Your mini-Zotero. Track papers, datasets, and foundational theory.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {references.length > 0 && (
                        <button className="btn" onClick={handleExportBibtex}>
                            📥 Export BibTeX
                        </button>
                    )}
                    <button className="btn btn-primary" onClick={() => setIsAdding(!isAdding)}>
                        {isAdding ? 'Cancel' : '+ Add Paper'}
                    </button>
                </div>
            </div>

            {isAdding && (
                <div className="card glass-panel animate-fade-in" style={{ marginBottom: '2rem', border: '1px solid hsl(var(--color-accent) / 0.3)' }}>

                    {/* Auto-Fetch Section */}
                    <div style={{ marginBottom: '1.5rem', paddingBottom: '1.5rem', borderBottom: '1px solid hsl(var(--color-border))' }}>
                        <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))', display: 'block', marginBottom: '0.5rem' }}>
                            Auto-Fill using DOI or ArXiv URL
                        </label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <input
                                className="input"
                                placeholder="e.g. 10.1145/12345 or https://arxiv.org/abs/2103.00020"
                                style={{ flex: 1 }}
                                value={fetchInput}
                                onChange={e => setFetchInput(e.target.value)}
                                onKeyDown={e => { if (e.key === 'Enter') handleFetchMetadata(e); }}
                            />
                            <button
                                type="button"
                                className="btn"
                                onClick={handleFetchMetadata}
                                disabled={isFetching || !fetchInput.trim()}
                            >
                                {isFetching ? 'Fetching...' : 'Fetch Metadata'}
                            </button>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Paper Title *</label>
                            <input className="input" autoFocus required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Authors</label>
                            <input className="input" placeholder="e.g. He et al." value={form.authors} onChange={e => setForm({ ...form, authors: e.target.value })} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '1rem' }}>
                            <div>
                                <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Year</label>
                                <input className="input" type="number" required value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} />
                            </div>
                            <div>
                                <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Venue (Conf/Journal)</label>
                                <input className="input" placeholder="e.g. CVPR" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} />
                            </div>
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Classification</label>
                            <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                                {Object.keys(CATEGORY_COLORS).map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>DOI / URL</label>
                            <input className="input" type="url" placeholder="https://..." value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} />
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                            <button type="submit" className="btn btn-primary" style={{ width: '200px' }}>Save Reference</button>
                        </div>
                    </form>
                </div>
            )}

            {references.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '4rem 2rem', border: '2px dashed hsl(var(--color-border))', borderRadius: 'var(--radius-lg)' }}>
                    <p style={{ color: 'hsl(var(--color-text-secondary))', fontSize: '1.1rem' }}>No references saved yet.</p>
                    <button className="btn" onClick={() => setIsAdding(true)} style={{ marginTop: '1rem' }}>Add your first paper</button>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
                    {references.sort((a, b) => b.year - a.year).map(ref => (
                        <div key={ref.id} className="card" style={{
                            position: 'relative', display: 'flex', flexDirection: 'column',
                            borderTop: `4px solid ${CATEGORY_COLORS[ref.category] || '#ccc'}`,
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                <span style={{
                                    background: `${CATEGORY_COLORS[ref.category]}20`,
                                    color: CATEGORY_COLORS[ref.category],
                                    padding: '2px 8px', borderRadius: '12px', fontSize: '0.7rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em'
                                }}>
                                    {ref.category}
                                </span>
                                <button
                                    onClick={() => handleDelete(ref.id)}
                                    style={{ border: 'none', background: 'none', color: 'hsl(var(--color-text-secondary))', cursor: 'pointer', padding: 0, opacity: 0.5 }}
                                    title="Delete Reference"
                                ><span style={{ fontSize: '1.2rem' }}>×</span></button>
                            </div>

                            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: 'hsl(var(--color-text-primary))', lineHeight: 1.4 }}>
                                {ref.title}
                            </h3>

                            <p style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>
                                {ref.authors}
                            </p>

                            <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid hsl(var(--color-border))', paddingTop: '0.75rem' }}>
                                <div style={{ fontSize: '0.85rem', fontWeight: 500, color: 'hsl(var(--color-text-secondary))' }}>
                                    {ref.venue} {ref.year}
                                </div>
                                {ref.link && (
                                    <a href={ref.link} target="_blank" rel="noopener noreferrer" style={{
                                        color: 'white', background: 'hsl(var(--color-accent))', textDecoration: 'none',
                                        fontSize: '0.8rem', padding: '4px 10px', borderRadius: '4px', fontWeight: 500, transition: 'opacity 0.2s'
                                    }} onMouseOver={e => e.target.style.opacity = 0.8} onMouseOut={e => e.target.style.opacity = 1}>
                                        View ↗
                                    </a>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

        </div>
    );
}
