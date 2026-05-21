import { useEffect, useState } from 'react';
import { get } from 'idb-keyval';

export function DataMigrator() {
    const [status, setStatus] = useState('checking'); // checking, available, migrating, done, error, hidden
    const [localCount, setLocalCount] = useState(0);

    useEffect(() => {
        const checkLocalData = async () => {
            const localProjects = await get('research_projects');
            if (true) { // Force show for debugging
                setLocalCount(localProjects ? localProjects.length : 0);
                setStatus('available');
            }
        };
        checkLocalData();
    }, []);

    const performMigration = async () => {
        setStatus('migrating');
        try {
            const localProjects = await get('research_projects');
            const localLogs = await get('research_logs') || [];
            const localAchievements = await get('research_achievements') || [];
            const localNotes = await get('research_global_notes') || [];
            const localCheatsheet = await get('research_cheatsheet') || [];

            // Fetch current server data to merge
            const resP = await fetch('/api/storage/research_projects');
            const serverP = (await resP.json()).value || [];

            const resL = await fetch('/api/storage/research_logs');
            const serverL = (await resL.json()).value || [];

            // Merge: Prefer local for ID conflicts if we are "restoring", OR just append if unique.
            // Simple merge: Filter server items that are NOT in local, then adding local items.
            // Actually, let's just use local items as truth for "Restore" or maybe merge?
            // Let's doing a smart merge: Keep server items, add local items if ID not present.

            const mergedProjects = [...serverP];
            localProjects.forEach(lp => {
                if (!mergedProjects.find(sp => sp.id === lp.id)) {
                    mergedProjects.push(lp);
                }
            });

            const mergedLogs = [...serverL];
            localLogs.forEach(ll => {
                if (!mergedLogs.find(sl => sl.id === ll.id)) {
                    mergedLogs.push(ll);
                }
            });

            // Write back
            await fetch('/api/storage/research_projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ value: mergedProjects })
            });

            await fetch('/api/storage/research_logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ value: mergedLogs })
            });

            if (localAchievements.length > 0) {
                await fetch('/api/storage/research_achievements', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ value: localAchievements })
                });
            }

            // ... do others if needed

            setStatus('done');
            setTimeout(() => {
                window.location.reload();
            }, 1000);

        } catch (err) {
            console.error(err);
            setStatus('error');
        }
    };

    const dismiss = () => {
        localStorage.setItem('migration_dismissed', 'true');
        setStatus('hidden');
    };

    if (status === 'hidden' || status === 'checking') return null;

    if (status === 'available') {
        return (
            <div style={{
                position: 'fixed', bottom: '20px', left: '20px',
                padding: '16px', background: 'hsl(var(--color-bg-card))', border: '1px solid hsl(var(--color-border))',
                borderRadius: '8px', boxShadow: 'var(--shadow-lg)', zIndex: 9999,
                maxWidth: '300px'
            }}>
                <h3 style={{ margin: '0 0 8px 0' }}>📂 Recover Data?</h3>
                <p style={{ margin: '0 0 12px 0', fontSize: '14px' }}>
                    Found {localCount} projects in your browser storage. Do you want to import them to the new database?
                </p>
                <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={performMigration} style={{
                            flex: 1, padding: '8px', background: '#2563eb', color: 'white',
                            border: 'none', borderRadius: '4px', cursor: 'pointer'
                        }}>
                            Import All
                        </button>
                        <button onClick={dismiss} style={{
                            flex: 1, padding: '8px', background: 'hsl(var(--color-bg-main))', color: 'hsl(var(--color-text-primary))',
                            border: '1px solid hsl(var(--color-border))', borderRadius: '4px', cursor: 'pointer'
                        }}>
                            Dismiss
                        </button>
                    </div>
                    <button onClick={async () => {
                        setStatus('migrating');
                        try {
                            const localLogs = await get('research_logs') || [];
                            console.log('Restoring logs count:', localLogs.length);

                            if (localLogs.length === 0) {
                                alert('No local logs found to recover.');
                                setStatus('available');
                                return;
                            }

                            // Fetch current server logs
                            const resL = await fetch('/api/storage/research_logs');
                            let serverLogs = (await resL.json()).value || [];

                            // Merge
                            let addedCount = 0;
                            const chunks = [];
                            const CHUNK_SIZE = 50;

                            // Send in chunks to be safe, but we need to accumulate them first to check duplicates
                            // actually simpler: just merge all in memory then send back. 
                            // 50mb limit is huge, so one shot should be fine unless > 50mb.
                            // If user has > 50mb of text logs that's insane, but images might be the cause.

                            for (const log of localLogs) {
                                if (!serverLogs.find(sl => sl.id === log.id)) {
                                    serverLogs.push(log);
                                    addedCount++;
                                }
                            }

                            console.log(`Merging ${addedCount} new logs. Total: ${serverLogs.length}`);

                            const payload = JSON.stringify({ value: serverLogs });
                            if (payload.length > 40 * 1024 * 1024) {
                                alert('Warning: Data is very large (>40MB). This might take a moment.');
                            }

                            const res = await fetch('/api/storage/research_logs', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: payload
                            });

                            if (!res.ok) {
                                throw new Error(await res.text());
                            }

                            alert(`Successfully recovered ${addedCount} logs! Reloading...`);
                            window.location.reload();
                        } catch (e) {
                            console.error(e);
                            alert('Failed to recover logs: ' + e.message);
                            setStatus('available');
                        }
                    }} style={{
                        marginTop: '8px', padding: '8px', background: '#059669', color: 'white',
                        border: 'none', borderRadius: '4px', cursor: 'pointer'
                    }}>
                        Force Recover Logs Only
                    </button>

                    <button onClick={async () => {
                        try {
                            console.log('--- DEBUGGING IDB ---');
                            const keys = await import('idb-keyval').then(m => m.keys());
                            console.log('Keys found:', keys);
                            let report = `Found ${keys.length} keys:\n`;
                            for (const key of keys) {
                                const val = await get(key);
                                const count = Array.isArray(val) ? val.length : 'N/A';
                                console.log(`Key: ${key}, Type: ${typeof val}, IsArray: ${Array.isArray(val)}, Count: ${count}`);
                                report += `- ${key}: ${count} items\n`;
                            }
                            alert(report);
                        } catch (e) {
                            alert('Debug error: ' + e.message);
                        }
                    }} style={{
                        marginTop: '8px', padding: '8px', background: '#4b5563', color: 'white',
                        border: 'none', borderRadius: '4px', cursor: 'pointer'
                    }}>
                        🐞 Debug Storage
                    </button>

                    <button onClick={async () => {
                        setStatus('migrating');
                        try {
                            const localCS = await get('research_cheatsheet') || [];
                            console.log('Restoring cheatsheet:', localCS.length);

                            // Get current server data
                            const res = await fetch('/api/storage/research_cheatsheet');
                            let serverCS = (await res.json()).value || [];

                            // Merge
                            for (const item of localCS) {
                                if (!serverCS.find(s => s.id === item.id)) {
                                    serverCS.push(item);
                                }
                            }

                            await fetch('/api/storage/research_cheatsheet', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ value: serverCS })
                            });

                            // Notes
                            const localNotes = await get('research_global_notes') || [];
                            const resN = await fetch('/api/storage/research_global_notes');
                            let serverNotes = (await resN.json()).value || [];
                            for (const item of localNotes) {
                                if (!serverNotes.find(s => s.id === item.id)) {
                                    serverNotes.push(item);
                                }
                            }
                            await fetch('/api/storage/research_global_notes', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ value: serverNotes })
                            });

                            alert('Restored Cheatsheet & Notes! Reloading...');
                            window.location.reload();
                        } catch (e) {
                            alert('Failed to recover extras: ' + e.message);
                            setStatus('available');
                        }
                    }} style={{
                        marginTop: '8px', padding: '8px', background: '#9333ea', color: 'white',
                        border: 'none', borderRadius: '4px', cursor: 'pointer'
                    }}>
                        ✨ Recover Notes & CheatSheet
                    </button>
                </div>
            </div>
        );
    }

    if (status === 'migrating') {
        return (
            <div style={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.8)', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
            }}>
                <div>
                    <h2>Migrating your data...</h2>
                    <p>Merging local data with server...</p>
                </div>
            </div>
        );
    }

    if (status === 'done') {
        return (
            <div style={{
                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(0,0,0,0.8)', color: 'white',
                display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
            }}>
                <div>
                    <h2>✅ Complete!</h2>
                    <p>Reloading...</p>
                </div>
            </div>
        );
    }

    return null;
}
