import { useEffect } from 'react';

export function useDailyBriefing(projects) {
    useEffect(() => {
        // Request permission on mount if not denied
        if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }

        const checkAndNotify = () => {
            if (Notification.permission !== 'granted') return;

            const now = new Date();
            // Check if it's 8:00 AM or later
            if (now.getHours() < 8) return;

            const todayStr = now.toDateString();
            const lastNotified = localStorage.getItem('last_briefing_date');

            // If already notified today, skip
            if (lastNotified === todayStr) return;

            // Calculate pending tasks
            const totalPending = projects.reduce((acc, p) => {
                return acc + (p.todos || []).filter(t => !t.done && !t.deletedAt).length;
            }, 0);

            if (totalPending > 0) {
                new Notification('Research Helper: Daily Briefing', {
                    body: `Good Morning! You have ${totalPending} pending tasks across your projects. Let's get things done! 🚀`,
                    icon: '/favicon.ico' // Assuming favicon exists
                });

                // Mark as notified for today
                localStorage.setItem('last_briefing_date', todayStr);
            }
        };

        // Check immediately on mount (in case user opens app after 8 AM)
        checkAndNotify();

        // Check every minute
        const intervalId = setInterval(checkAndNotify, 60000);

        return () => clearInterval(intervalId);
    }, [projects]); // Re-run if projects change (activates once data is loaded)
}
