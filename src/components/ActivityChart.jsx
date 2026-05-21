
import React from 'react';

export function ActivityChart({ history }) {
    // 1. Get last 7 days (including today)
    const getLast7Days = () => {
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            days.push(d.toISOString().split('T')[0]);
        }
        return days;
    };

    const days = getLast7Days();

    // 2. Map history to these days
    const data = days.map(date => {
        const entry = history.find(h => h.date === date);
        return {
            date,
            dayLabel: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
            read: entry ? entry.read : 0,
            coded: entry ? entry.coded : 0
        };
    });

    // 3. Simple normalization for chart height
    const maxVal = Math.max(...data.map(d => Math.max(d.read, d.coded * 10)), 10); // Code hours weighted x10 for visibility? Or just parallel.
    // Let's just track "Activity Points" roughly or separate bars?
    // Let's do stacked or side-by-side. 
    // Simplest: Single bar representing "Activity Score" (Read + Code*10 + Write/10)
    // Or just "Pages Read" for now as the primary metric requested.
    // User asked for "Progress" generally.

    // Let's do 2 lines? SVG Line chart is easier for multiple metrics.
    // Let's do Bar chart for "Pages Read" (Blue) and Line for "Code Hours" (Green).

    const height = 150;
    const width = 300;
    const padding = 20;
    const barWidth = 20;
    const gap = (width - padding * 2) / 7;

    return (
        <div className="card" style={{ marginBottom: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', color: 'hsl(var(--color-text-secondary))', alignSelf: 'flex-start', marginBottom: '1rem' }}>Last 7 Days Activity</h3>
            <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
                {/* Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map(t => (
                    <line
                        key={t}
                        x1={padding}
                        y1={height - padding - (t * (height - padding * 2))}
                        x2={width - padding}
                        y2={height - padding - (t * (height - padding * 2))}
                        stroke="hsl(var(--color-border))"
                        strokeWidth="1"
                        strokeDasharray="4"
                    />
                ))}

                {data.map((d, i) => {
                    const x = padding + i * gap + gap / 2;
                    // Read Bar (Blue)
                    const readHeight = (d.read / maxVal) * (height - padding * 2);

                    return (
                        <g key={d.date}>
                            {/* Bar for Reading */}
                            <rect
                                x={x - barWidth / 2}
                                y={height - padding - readHeight}
                                width={barWidth}
                                height={readHeight}
                                fill="#3b82f6"
                                rx="4"
                                opacity="0.8"
                            >
                                <title>{d.read} Pages</title>
                            </rect>

                            {/* Label */}
                            <text
                                x={x}
                                y={height}
                                textAnchor="middle"
                                fontSize="10"
                                fill="hsl(var(--color-text-secondary))"
                            >
                                {d.dayLabel}
                            </text>
                        </g>
                    );
                })}
            </svg>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '10px', fontSize: '0.8rem', color: 'hsl(var(--color-text-secondary))' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <div style={{ width: 10, height: 10, background: '#3b82f6', borderRadius: 2 }}></div> Pages Read
                </div>
            </div>
        </div>
    );
}
