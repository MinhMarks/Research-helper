
import { useAsyncStorage } from '../hooks/useAsyncStorage';

const MILESTONES = [
    { id: 'reader_100', label: '📚 100 Pages Read', threshold: 100, metric: 'totalRead' },
    { id: 'reader_500', label: '📚 500 Pages Read', threshold: 500, metric: 'totalRead' },
    { id: 'reader_1000', label: '📖 1000 Pages Read', threshold: 1000, metric: 'totalRead' },
    { id: 'writer_1k', label: '✍️ 1k Words', threshold: 1000, metric: 'totalWritten' },
    { id: 'writer_10k', label: '✍️ 10k Words', threshold: 10000, metric: 'totalWritten' },
    { id: 'writer_50k', label: '✍️ 50k Words', threshold: 50000, metric: 'totalWritten' },
    { id: 'coder_10', label: '💻 10 Hours Coded', threshold: 10, metric: 'totalCoded' },
    { id: 'coder_50', label: '💻 50 Hours Coded', threshold: 50, metric: 'totalCoded' },
    { id: 'streak_3', label: '🔥 3 Day Streak', threshold: 3, metric: 'streak' },
    { id: 'streak_7', label: '🔥 7 Day Streak', threshold: 7, metric: 'streak' },
];

export function useResearchStats() {
    // 1. Stats State
    const [stats, setStats, loadingStats] = useAsyncStorage('research_stats', {
        totalRead: 0,
        totalWritten: 0,
        totalCoded: 0,
        streak: 0,
        lastActivityDate: null,
        history: [], // { date: 'YYYY-MM-DD', read: 0, written: 0, coded: 0 }
        unlockedMilestones: []
    });

    // 2. Progress Items State
    const [progressItems, setProgressItems, loadingItems] = useAsyncStorage('research_progress_items', []);

    const getTodayStr = () => new Date().toISOString().split('T')[0];

    // --- Stats Logic ---
    const logActivity = (type, amount) => {
        setStats(prev => {
            const today = getTodayStr();
            const lastDate = prev.lastActivityDate;

            // Streak Logic
            let newStreak = prev.streak;
            if (lastDate !== today) {
                // Check if yesterday was skipped
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                const yesterdayStr = yesterday.toISOString().split('T')[0];

                if (lastDate === yesterdayStr) {
                    newStreak += 1;
                } else if (!lastDate) {
                    newStreak = 1;
                } else {
                    newStreak = 1; // Broken streak
                }
            }
            // If same day, don't increment streak, just update stats

            // Update Totals
            const newStats = { ...prev, streak: newStreak, lastActivityDate: today };
            if (type === 'read') newStats.totalRead += amount;
            if (type === 'write') newStats.totalWritten += amount;
            if (type === 'code') newStats.totalCoded += amount;

            // Update Milestone
            const newUnlocked = [...(prev.unlockedMilestones || [])];
            MILESTONES.forEach(m => {
                if (!newUnlocked.includes(m.id)) {
                    if (newStats[m.metric] >= m.threshold) {
                        newUnlocked.push(m.id);
                        // We could trigger a toast here
                    }
                }
            });
            newStats.unlockedMilestones = newUnlocked;

            // Update History
            const history = [...(prev.history || [])];
            const todayEntryIndex = history.findIndex(h => h.date === today);
            if (todayEntryIndex >= 0) {
                const entry = history[todayEntryIndex];
                if (type === 'read') entry.read = (entry.read || 0) + amount;
                if (type === 'write') entry.written = (entry.written || 0) + amount;
                if (type === 'code') entry.coded = (entry.coded || 0) + amount;
                history[todayEntryIndex] = entry;
            } else {
                const newEntry = { date: today, read: 0, written: 0, coded: 0 };
                if (type === 'read') newEntry.read = amount;
                if (type === 'write') newEntry.written = amount;
                if (type === 'code') newEntry.coded = amount;
                history.push(newEntry);
            }
            newStats.history = history;

            return newStats;
        });
    };

    // --- Progress Item Management ---
    const addProgressItem = (type, title, total = 100, linkedProjectId = null) => {
        const newItem = {
            id: crypto.randomUUID(),
            type, // 'textbook', 'code', 'latex'
            title,
            current: 0,
            total: type === 'textbook' ? total : 100, // Default 100 for % based
            linkedProjectId,
            notes: [],
            lastUpdated: Date.now()
        };
        setProgressItems(prev => [newItem, ...prev]);
        return newItem;
    };

    const updateProgressValue = (id, newCurrent, addLogCallback = null) => {
        setProgressItems(prev => {
            const index = prev.findIndex(item => item.id === id);
            if (index === -1) return prev;

            const item = prev[index];
            const diff = newCurrent - item.current;

            if (diff > 0) {
                // 1. Auto-log to linked project if callback provided
                if (addLogCallback && item.linkedProjectId) {
                    const metricLabel = item.type === 'textbook' ? 'pages' : '%';
                    // We can't call addLogCallback inside the setState reducer properly if it causes side effects?
                    // Actually useAsyncStorage setState is mostly synchronous in React state terms, but best to do side effects outside.
                    // But we are inside the setProgressItems callback? 
                    // Safe way: we can't easily trigger side effect HERE.
                    // Fix: Do the side effect BEFORE calling setProgressItems? 
                    // No, we need current item.
                }
            }
            // For now, let's keep it simple in reducer, but ideally we move logic out. 
            // We will do the logging in the next iter or just trust the Component to do it? 
            // The ProgressView calls this. 

            const updatedItem = { ...item, current: newCurrent, lastUpdated: Date.now() };
            const newItems = [...prev];
            newItems[index] = updatedItem;
            return newItems;
        });

        // Handle side effects (Stats + Project Log)
        // We need to find the item to know the diff. 
        // This is tricky with async state. 
        // A better pattern: Read state, then update. 
        // But `progressItems` is in hook scope. 
        const item = progressItems.find(i => i.id === id);
        if (item) {
            const diff = newCurrent - item.current;
            if (diff > 0) {
                if (item.type === 'textbook') logActivity('read', diff);
                // if (item.type === 'code') logActivity('code', 1); 

                if (addLogCallback && item.linkedProjectId) {
                    const metricLabel = item.type === 'textbook' ? 'pages' : '%';
                    addLogCallback(item.linkedProjectId, `Progress on "${item.title}": +${diff} ${metricLabel} (${newCurrent}/${item.total})`);
                }
            }
        }
    };

    const addProgressNote = (itemId, text) => {
        setProgressItems(prev => prev.map(item =>
            item.id === itemId
                ? { ...item, notes: [...item.notes, { id: crypto.randomUUID(), text, date: Date.now() }] }
                : item
        ));
    };

    const deleteProgressItem = (id) => {
        setProgressItems(prev => prev.filter(i => i.id !== id));
    };

    return {
        stats,
        logActivity,
        loading: loadingStats || loadingItems,
        MILESTONES,
        progressItems,
        addProgressItem,
        updateProgressValue,
        addProgressNote,
        deleteProgressItem
    };
}
