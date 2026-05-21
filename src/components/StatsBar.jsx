
import React from 'react';

export function StatsBar({ stats }) {
    if (!stats) return null;

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 20px',
            background: '#1f2937',
            color: 'white',
            marginBottom: '10px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '1.1em', color: '#fbbf24' }}>
                    🔥 {stats.streak} Day Streak
                </div>
                <div style={{ width: '1px', height: '20px', background: '#4b5563' }}></div>
                <div>📚 {stats.totalRead} Pages</div>
                <div>✍️ {stats.totalWritten} Words</div>
                <div>💻 {stats.totalCoded} Hours</div>
            </div>

            <div style={{ fontSize: '0.9em', color: '#9ca3af' }}>
                Keep it up!
            </div>
        </div>
    );
}
