export function SideNav({ currentPath, onHome, onCheatSheet, onGeneralLog, onProgress, onSettings, onToggleTheme, isDarkMode }) {
    const getButtonStyle = (path) => ({
        padding: '0.5rem',
        fontSize: '1.5rem',
        color: 'hsl(var(--color-text-secondary))',
        background: currentPath === path ? 'hsl(var(--color-bg-main))' : 'transparent',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: 'none',
        cursor: 'pointer',
        transition: 'background 0.2s'
    });

    const iconStyle = {
        fontSize: '1.5rem',
        lineHeight: 1
    };

    return (
        <div style={{
            width: '60px',
            background: 'hsl(var(--color-bg-card))',
            borderRight: '1px solid hsl(var(--color-border))',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '1rem 0',
            gap: '1.5rem',
            boxShadow: '2px 0 5px rgba(0,0,0,0.02)',
            zIndex: 50
        }}>
            <div
                onClick={onHome}
                title="Home"
                style={{ cursor: 'pointer', transition: 'transform 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
                <img src="/Nobel_Prize.png" alt="Logo" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
            </div>

            <button
                onClick={onHome}
                className="btn"
                title="Projects"
                style={getButtonStyle('/')}
            >
                🏠
            </button>

            <button
                onClick={onCheatSheet}
                className="btn"
                title="Cheat Sheet"
                style={getButtonStyle('/cheatsheet')} /* pseudo route for modal */
            >
                📋
            </button>

            <button
                onClick={onGeneralLog}
                className="btn"
                title="General Log"
                style={getButtonStyle('/generallog')} /* pseudo route for modal */
            >
                📓
            </button>

            <button
                onClick={onProgress}
                className="btn"
                title="Progress Tracking"
                style={getButtonStyle('/progress')}
            >
                <div style={iconStyle}>📊</div>
            </button>

            <div style={{ flex: 1 }}></div>

            <button
                onClick={onToggleTheme}
                className="btn"
                title={`Switch to ${isDarkMode ? 'Light' : 'Dark'} Mode`}
                style={getButtonStyle('#theme')}
            >
                <div style={iconStyle}>{isDarkMode ? '🌙' : '☀️'}</div>
            </button>

            <button
                onClick={onSettings}
                className="btn"
                title="Settings"
                style={{ ...getButtonStyle('/settings'), marginTop: 'auto' }} // Push to bottom
            >
                <div style={iconStyle}>⚙️</div>
            </button>


        </div>
    );
}
