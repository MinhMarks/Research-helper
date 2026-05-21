
import React, { useRef } from 'react';
import { useToast } from './ToastContext';

export function SettingsView() {
    const { success, error, info } = useToast();
    const fileInputRef = useRef(null);

    const handleExport = async () => {
        try {
            window.location.href = '/api/backup';
            success('Backup download started');
        } catch (e) {
            error('Failed to export data');
            console.error(e);
        }
    };

    const handleImportClick = () => {
        if (fileInputRef.current) fileInputRef.current.click();
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!confirm('WARNING: This will overwrite all your current data with the backup file. Continue?')) {
            e.target.value = ''; // Reset
            return;
        }

        try {
            const text = await file.text();
            const json = JSON.parse(text);

            const res = await fetch('/api/restore', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(json)
            });

            if (res.ok) {
                success('Data restored successfully! Reloading...');
                setTimeout(() => window.location.reload(), 1500);
            } else {
                throw new Error('Server rejected restore');
            }
        } catch (e) {
            error('Failed to restore data. Invalid file?');
            console.error(e);
        }
        e.target.value = ''; // Reset
    };

    const handleReset = async () => {
        const phrase = "DELETE ALL";
        const input = prompt(`DANGER: This will wipe ALL data. Type "${phrase}" to confirm:`);

        if (input !== phrase) {
            if (input !== null) info('Reset cancelled (incorrect phrase)');
            return;
        }

        try {
            // Restore with an empty structure
            const emptyState = {
                projects: [],
                logs: [],
                research_stats: {},
                research_progress_items: []
            };

            const res = await fetch('/api/restore', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(emptyState)
            });

            if (res.ok) {
                success('Application has been reset. Reloading...');
                setTimeout(() => window.location.reload(), 1500);
            } else {
                throw new Error('Reset failed');
            }
        } catch (e) {
            error('Failed to reset application');
            console.error(e);
        }
    };

    return (
        <div className="container" style={{ padding: '2rem', maxWidth: '800px' }}>
            <div style={{ marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.8rem', color: 'hsl(var(--color-text-primary))', margin: 0 }}>Settings</h2>
                <p style={{ color: 'hsl(var(--color-text-secondary))' }}>Manage your application data and preferences.</p>
            </div>

            <div className="card" style={{ marginBottom: '2rem' }}>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    💾 Data Management
                </h3>

                <div style={{ display: 'grid', gap: '1.5rem' }}>

                    {/* Backup */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1.5rem', borderBottom: '1px solid hsl(var(--color-border))' }}>
                        <div>
                            <div style={{ fontWeight: '600', color: 'hsl(var(--color-text-primary))' }}>Backup Data</div>
                            <div style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>Download a snapshot of all your projects and stats.</div>
                        </div>
                        <button onClick={handleExport} className="btn btn-secondary">
                            ⬇️ Download Backup
                        </button>
                    </div>

                    {/* Restore */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1.5rem', borderBottom: '1px solid hsl(var(--color-border))' }}>
                        <div>
                            <div style={{ fontWeight: '600', color: 'hsl(var(--color-text-primary))' }}>Restore Data</div>
                            <div style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>Import a previously saved backup file.</div>
                        </div>
                        <div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                style={{ display: 'none' }}
                                onChange={handleFileChange}
                                accept=".json"
                            />
                            <button onClick={handleImportClick} className="btn btn-secondary">
                                ⬆️ Import Backup
                            </button>
                        </div>
                    </div>

                    {/* Danger Zone */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div style={{ fontWeight: '600', color: 'hsl(0, 84%, 60%)' }}>Danger Zone</div>
                            <div style={{ fontSize: '0.9rem', color: 'hsl(var(--color-text-secondary))' }}>Irreversibly wipe all data and start fresh.</div>
                        </div>
                        <button onClick={handleReset} className="btn btn-danger">
                            ⚠️ Factory Reset
                        </button>
                    </div>

                </div>
            </div>

            <div className="card">
                <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>ℹ️ About</h3>
                <p style={{ color: 'hsl(var(--color-text-secondary))', fontSize: '0.9rem' }}>
                    **Research Helper v1.2**<br />
                    Powered by AI & Agentic Workflow.
                </p>
            </div>
        </div>
    );
}
