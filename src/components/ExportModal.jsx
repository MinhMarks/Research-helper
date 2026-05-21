import { useState, useEffect } from 'react';

export function ExportModal({ project, logs, onClose }) {
    const [includeInfo, setIncludeInfo] = useState(true);
    const [includeResources, setIncludeResources] = useState(true);
    const [includeLogs, setIncludeLogs] = useState(true);
    const [selectedFields, setSelectedFields] = useState(new Set(project.schema?.map(f => f.id) || []));
    const [preview, setPreview] = useState('');
    const [format, setFormat] = useState('markdown'); // 'markdown' | 'csv'

    const toggleField = (id) => {
        const next = new Set(selectedFields);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedFields(next);
    };

    const generateCSV = () => {
        // Columns: Timestamp, Content, [Custom Fields], Legacy Metric Name, Legacy Metric Value
        const schemaFields = project.schema || [];
        const headers = ['Timestamp', 'Content', ...schemaFields.map(f => f.name), 'Metric Name', 'Metric Value'];

        let csvContent = headers.map(h => `"${h}"`).join(',') + '\n';

        logs.forEach(log => {
            const date = new Date(log.timestamp).toLocaleString();
            const contentSafe = (log.content || '').replace(/"/g, '""'); // Escape quotes

            const fieldValues = schemaFields.map(f => {
                const val = log.customData?.[f.id] || '';
                return `"${String(val).replace(/"/g, '""')}"`;
            });

            const metricName = log.metrics?.name || '';
            const metricValue = log.metrics?.value || '';

            const row = [`"${date}"`, `"${contentSafe}"`, ...fieldValues, `"${metricName}"`, `"${metricValue}"`];
            csvContent += row.join(',') + '\n';
        });

        return csvContent;
    };

    useEffect(() => {
        if (format === 'markdown') {
            const generateMarkdown = () => {
                let md = `# ${project.name}\n\n`;

                if (includeInfo) {
                    md += `**Description**: ${project.description || 'N/A'}\n`;
                    md += `**Export Date**: ${new Date().toLocaleDateString()}\n\n`;
                }

                if (includeResources && project.resources?.length > 0) {
                    md += `## Resources\n`;
                    project.resources.forEach(r => {
                        md += `- [${r.name}](${r.link})\n`;
                    });
                    md += `\n`;
                }

                if (includeLogs && logs.length > 0) {
                    md += `## Research Logs\n\n`;
                    logs.forEach(log => {
                        md += `### ${new Date(log.timestamp).toLocaleString()}\n`;
                        // Custom Fields
                        if (log.customData) {
                            let hasFields = false;
                            Object.entries(log.customData).forEach(([id, val]) => {
                                if (selectedFields.has(id)) {
                                    const fieldName = project.schema?.find(f => f.id === id)?.name || 'Unknown';
                                    md += `- **${fieldName}**: ${val}\n`;
                                    hasFields = true;
                                }
                            });
                            if (hasFields) md += `\n`;
                        }
                        // Content
                        md += `${log.content}\n\n`;

                        if (log.metrics) {
                            md += `- **${log.metrics.name}**: ${log.metrics.value}\n\n`;
                        }

                        md += `---\n\n`;
                    });
                }

                setPreview(md);
            };
            generateMarkdown();
        } else {
            setPreview(generateCSV());
        }
    }, [includeInfo, includeResources, includeLogs, selectedFields, project, logs, format]);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(preview);
        alert('Copied to clipboard!');
    };

    const downloadFile = () => {
        const ext = format === 'csv' ? 'csv' : 'md';
        const type = format === 'csv' ? 'text/csv' : 'text/markdown';
        const blob = new Blob([preview], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name.replace(/\s+/g, '_')}_export.${ext}`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="modal-backdrop">
            <div className="card" style={{ width: '800px', maxWidth: '95%', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h2 style={{ fontSize: '1.25rem', margin: 0 }}>Export Project Data</h2>
                    <button onClick={onClose} style={{ border: 'none', background: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                </div>

                <div style={{ display: 'flex', gap: '2rem', flex: 1, minHeight: 0 }}>
                    {/* Options Panel */}
                    <div style={{ width: '250px', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
                        <div>
                            <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Format</h3>
                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                                    <input type="radio" name="format" checked={format === 'markdown'} onChange={() => setFormat('markdown')} />
                                    Markdown
                                </label>
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                                    <input type="radio" name="format" checked={format === 'csv'} onChange={() => setFormat('csv')} />
                                    CSV
                                </label>
                            </div>
                        </div>

                        {format === 'markdown' && (
                            <>
                                <div>
                                    <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>General</h3>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                        <input type="checkbox" checked={includeInfo} onChange={e => setIncludeInfo(e.target.checked)} />
                                        Project Info
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                        <input type="checkbox" checked={includeResources} onChange={e => setIncludeResources(e.target.checked)} />
                                        Resources List
                                    </label>
                                </div>

                                <div>
                                    <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Logs</h3>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                        <input type="checkbox" checked={includeLogs} onChange={e => setIncludeLogs(e.target.checked)} />
                                        Include Logs
                                    </label>

                                    {includeLogs && project.schema && project.schema.length > 0 && (
                                        <div style={{ marginLeft: '1.5rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                            <p style={{ fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>Include Fields:</p>
                                            {project.schema.map(field => (
                                                <label key={field.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedFields.has(field.id)}
                                                        onChange={() => toggleField(field.id)}
                                                    />
                                                    {field.name}
                                                </label>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>

                    {/* Preview Panel */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <h3 style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>Preview</h3>
                        <textarea
                            readOnly
                            value={preview}
                            style={{ flex: 1, width: '100%', resize: 'none', fontFamily: 'monospace', fontSize: '0.85rem', padding: '1rem' }}
                            className="input"
                        />
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid hsl(var(--color-border))' }}>
                    <button className="btn" onClick={onClose}>Cancel</button>
                    <button className="btn" onClick={copyToClipboard}>📋 Copy Text</button>
                    <button className="btn btn-primary" onClick={downloadFile}>⬇ Download .{format === 'csv' ? 'csv' : 'md'}</button>
                </div>
            </div>
        </div>
    );
}
