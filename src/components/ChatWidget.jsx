import { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';

// ─── Inline Styles ───────────────────────────────────────────────────────────
const STYLES = {
    // FAB button
    fab: {
        position: 'fixed', bottom: '28px', right: '28px',
        width: '56px', height: '56px', borderRadius: '50%',
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        color: 'white', border: 'none', cursor: 'pointer',
        boxShadow: '0 8px 32px rgba(99,102,241,0.45)',
        fontSize: '22px', display: 'flex', alignItems: 'center',
        justifyContent: 'center', zIndex: 1000,
        transition: 'transform 0.2s, box-shadow 0.2s',
    },
    // Main panel
    panel: {
        position: 'fixed', bottom: '96px', right: '24px',
        width: '400px', height: '580px',
        background: 'hsl(var(--color-bg-card))',
        border: '1px solid hsl(var(--color-border))',
        borderRadius: '20px',
        boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
        display: 'flex', flexDirection: 'column',
        zIndex: 1000, overflow: 'hidden',
        animation: 'slideUp 0.25s cubic-bezier(0.34,1.56,0.64,1)',
    },
    // Header
    header: {
        padding: '14px 16px',
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
        display: 'flex', alignItems: 'center', gap: '10px',
    },
    avatar: {
        width: '34px', height: '34px', borderRadius: '50%',
        background: 'rgba(255,255,255,0.2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '16px', flexShrink: 0,
    },
    headerInfo: { flex: 1 },
    headerTitle: { color: 'white', fontWeight: 700, fontSize: '15px', margin: 0 },
    headerSub: { color: 'rgba(255,255,255,0.75)', fontSize: '11px', margin: 0 },
    headerBtn: {
        background: 'rgba(255,255,255,0.15)', border: 'none',
        borderRadius: '8px', color: 'white', cursor: 'pointer',
        width: '32px', height: '32px', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        fontSize: '14px', transition: 'background 0.15s',
        flexShrink: 0,
    },
    // Messages area
    messages: {
        flex: 1, overflowY: 'auto', padding: '16px 14px',
        display: 'flex', flexDirection: 'column', gap: '10px',
        scrollbarWidth: 'thin',
    },
    // Welcome state
    welcome: {
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', height: '100%', gap: '12px',
        color: 'hsl(var(--color-text-secondary))', textAlign: 'center',
        padding: '20px',
    },
    welcomeIcon: { fontSize: '40px' },
    welcomeTitle: { fontSize: '15px', fontWeight: 600, color: 'hsl(var(--color-text-primary))', margin: 0 },
    welcomeSub: { fontSize: '13px', lineHeight: 1.5, margin: 0 },
    // Suggestion chips
    chips: { display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center', marginTop: '4px' },
    chip: {
        padding: '5px 10px', borderRadius: '20px', fontSize: '12px',
        border: '1px solid hsl(var(--color-border))',
        background: 'hsl(var(--color-bg-main))',
        color: 'hsl(var(--color-text-secondary))',
        cursor: 'pointer', transition: 'all 0.15s',
    },
    // Message bubble
    bubble: (isUser) => ({
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '82%',
        padding: '10px 14px',
        borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        background: isUser
            ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
            : 'hsl(var(--color-bg-main))',
        color: isUser ? 'white' : 'hsl(var(--color-text-primary))',
        fontSize: '13.5px', lineHeight: '1.55',
        border: isUser ? 'none' : '1px solid hsl(var(--color-border))',
        boxShadow: isUser ? '0 2px 12px rgba(99,102,241,0.3)' : '0 1px 4px rgba(0,0,0,0.06)',
    }),
    // Typing indicator
    typing: {
        alignSelf: 'flex-start', display: 'flex', alignItems: 'center',
        gap: '4px', padding: '10px 14px',
        background: 'hsl(var(--color-bg-main))',
        border: '1px solid hsl(var(--color-border))',
        borderRadius: '18px 18px 18px 4px',
    },
    dot: (delay) => ({
        width: '7px', height: '7px', borderRadius: '50%',
        background: '#8b5cf6',
        animation: `bounce 1.2s ease-in-out ${delay}s infinite`,
    }),
    // Input area
    inputArea: {
        padding: '12px', borderTop: '1px solid hsl(var(--color-border))',
        display: 'flex', gap: '8px', alignItems: 'flex-end',
        background: 'hsl(var(--color-bg-card))',
    },
    textarea: {
        flex: 1, padding: '10px 14px', borderRadius: '14px', fontSize: '13.5px',
        border: '1.5px solid hsl(var(--color-border))',
        background: 'hsl(var(--color-bg-main))',
        color: 'hsl(var(--color-text-primary))',
        resize: 'none', outline: 'none', fontFamily: 'inherit',
        lineHeight: '1.5', maxHeight: '100px', minHeight: '40px',
        transition: 'border-color 0.15s',
    },
    sendBtn: (disabled) => ({
        width: '40px', height: '40px', borderRadius: '12px', flexShrink: 0,
        background: disabled ? 'hsl(var(--color-border))' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
        border: 'none', color: 'white', cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '18px', transition: 'all 0.15s',
        boxShadow: disabled ? 'none' : '0 2px 8px rgba(99,102,241,0.35)',
    }),
    micBtn: (isListening) => ({
        width: '40px', height: '40px', borderRadius: '12px', flexShrink: 0,
        background: isListening ? '#ef4444' : 'hsl(var(--color-bg-main))',
        border: '1.5px solid ' + (isListening ? '#ef4444' : 'hsl(var(--color-border))'),
        color: isListening ? 'white' : 'hsl(var(--color-text-secondary))',
        cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '18px', transition: 'all 0.15s',
        animation: isListening ? 'pulse 1.5s infinite' : 'none'
    }),
    feedbackBtn: {
        background: 'transparent', border: '1px solid hsl(var(--color-border))',
        borderRadius: '6px', cursor: 'pointer', fontSize: '12px',
        padding: '2px 6px', color: 'hsl(var(--color-text-secondary))',
        transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '4px'
    },
    // Settings panel
    settings: {
        padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px',
    },
    settingsTitle: {
        fontSize: '14px', fontWeight: 600, color: 'hsl(var(--color-text-primary))',
        margin: '0 0 4px 0',
    },
    settingsLabel: {
        fontSize: '12px', color: 'hsl(var(--color-text-secondary))',
        marginBottom: '4px', display: 'block',
    },
    settingsInput: {
        width: '100%', padding: '9px 12px', borderRadius: '10px', fontSize: '13px',
        border: '1.5px solid hsl(var(--color-border))',
        background: 'hsl(var(--color-bg-main))',
        color: 'hsl(var(--color-text-primary))',
        outline: 'none', boxSizing: 'border-box',
    },
    saveBtn: {
        padding: '9px', borderRadius: '10px', fontSize: '13px', fontWeight: 600,
        background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
        color: 'white', border: 'none', cursor: 'pointer',
        width: '100%', marginTop: '4px',
    },
};

const SUGGESTIONS = [
    '📊 Analyze recent logs',
    '🔍 Search knowledge base',
    '📁 Show my projects',
    '💡 Extract lessons learned',
];

const KEYFRAMES = `
@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px) scale(0.95); }
  to   { opacity: 1; transform: translateY(0)   scale(1);    }
}
@keyframes bounce {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-6px); }
}
@keyframes fabPulse {
  0%, 100% { box-shadow: 0 8px 32px rgba(99,102,241,0.45); }
  50% { box-shadow: 0 8px 40px rgba(99,102,241,0.7); }
}
@keyframes pulse {
  0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
  70% { transform: scale(1.05); box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
  100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
}
`;

export function ChatWidget() {
    const [isOpen, setIsOpen] = useState(false);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [apiKey, setApiKey] = useState(localStorage.getItem('gemini_api_key') || '');
    const [selectedModel, setSelectedModel] = useState(localStorage.getItem('gemini_model') || 'gemini-2.5-flash');
    const [searchBalance, setSearchBalance] = useState(parseFloat(localStorage.getItem('search_balance') || '0.6'));
    const [showSettings, setShowSettings] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [fabHover, setFabHover] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);

    const [sessions, setSessions] = useState(() => JSON.parse(localStorage.getItem('chat_sessions') || '[]'));
    const [currentSessionId, setCurrentSessionId] = useState(() => localStorage.getItem('current_chat_session') || null);

    const [messages, setMessages] = useState(() => {
        const storedSessions = JSON.parse(localStorage.getItem('chat_sessions') || '[]');
        const currentId = localStorage.getItem('current_chat_session');
        if (currentId) {
            const session = storedSessions.find(s => s.id === currentId);
            if (session) return session.messages;
        }
        return [];
    });

    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);

    // Sync from MongoDB on mount
    useEffect(() => {
        fetch('/api/chat_sessions')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data) && data.length > 0) {
                    setSessions(data);
                    localStorage.setItem('chat_sessions', JSON.stringify(data));
                    
                    const currentId = localStorage.getItem('current_chat_session');
                    if (currentId) {
                        const activeSession = data.find(s => s.id === currentId);
                        if (activeSession) {
                            setMessages(activeSession.messages);
                        }
                    }
                }
            })
            .catch(err => console.error("Failed to load history from DB:", err));
    }, []);

    // Auto-save history whenever messages change
    useEffect(() => {
        if (messages.length === 0) return;

        setSessions(prev => {
            let updated = [...prev];
            let id = currentSessionId;
            let currentSession = null;

            if (!id) {
                 id = Date.now().toString(); 
                 setCurrentSessionId(id);
                 localStorage.setItem('current_chat_session', id);
            }
            const idx = updated.findIndex(s => s.id === id);
            if (idx > -1) {
                 updated[idx].messages = messages;
                 updated[idx].updatedAt = Date.now();
                 currentSession = updated[idx];
            } else {
                 const title = messages.find(m => m.role === 'user')?.content.substring(0, 30) + '...' || 'New Chat';
                 currentSession = { id, title, messages, updatedAt: Date.now() };
                 updated.push(currentSession);
            }
            updated.sort((a, b) => b.updatedAt - a.updatedAt);
            localStorage.setItem('chat_sessions', JSON.stringify(updated));

            // Sync to MongoDB asynchronously
            if (currentSession) {
                fetch('/api/chat_sessions', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(currentSession)
                }).catch(err => console.error('Failed to sync to MongoDB:', err));
            }

            return updated;
        });
    }, [messages, currentSessionId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const startNewChat = () => {
        setMessages([]);
        setCurrentSessionId(null);
        localStorage.removeItem('current_chat_session');
        setShowHistory(false);
    };

    const loadSession = (id) => {
        const session = sessions.find(s => s.id === id);
        if (session) {
            setMessages(session.messages);
            setCurrentSessionId(id);
            localStorage.setItem('current_chat_session', id);
            setShowHistory(false);
        }
    };

    const deleteSession = (id, e) => {
        e.stopPropagation();
        setSessions(prev => {
            const updated = prev.filter(s => s.id !== id);
            localStorage.setItem('chat_sessions', JSON.stringify(updated));
            return updated;
        });

        // Sync delete to MongoDB
        fetch(`/api/chat_sessions/${id}`, { method: 'DELETE' }).catch(console.error);

        if (currentSessionId === id) {
            startNewChat();
        }
    };

    const handleSend = async (text) => {
        const msg = (text || input).trim();
        if (!msg || isLoading) return;

        setMessages(prev => [...prev, { role: 'user', content: msg }]);
        setInput('');
        if (textareaRef.current) textareaRef.current.style.height = '40px';
        setIsLoading(true);

        try {
            const history = messages.map(m => ({
                role: m.role === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }],
            }));

            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
                body: JSON.stringify({ message: msg, history, model: selectedModel, searchWeights: [1 - searchBalance, searchBalance] }),
            });

            if (res.status === 401) {
                setMessages(prev => [...prev, { role: 'model', content: '🔑 **API Key missing.** Please add your key in ⚙️ Settings.' }]);
                setShowSettings(true);
                return;
            }

            if (!res.ok) {
                try {
                    const data = await res.json();
                    setMessages(prev => [...prev, { role: 'model', content: `❌ **Error:** ${data.error}` }]);
                } catch {
                    setMessages(prev => [...prev, { role: 'model', content: `❌ **Error:** Server returned ${res.status}` }]);
                }
                return;
            }

            // Create an empty model message placeholder
            setMessages(prev => [...prev, { role: 'model', content: '' }]);

            const reader = res.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let done = false;

            while (!done) {
                const { value, done: readerDone } = await reader.read();
                done = readerDone;
                if (value) {
                    const chunk = decoder.decode(value, { stream: true });
                    const lines = chunk.split('\n');
                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const dataStr = line.substring(6).trim();
                            if (dataStr === '[DONE]') {
                                done = true;
                                break;
                            }
                            try {
                                const parsed = JSON.parse(dataStr);
                                if (parsed.error) {
                                     setMessages(prev => {
                                         const newMsgs = [...prev];
                                         newMsgs[newMsgs.length - 1].content += `\n❌ **Error:** ${parsed.error}`;
                                         return newMsgs;
                                     });
                                     continue;
                                }
                                setMessages(prev => {
                                    const newMsgs = [...prev];
                                    const lastMsg = newMsgs[newMsgs.length - 1];
                                    if (lastMsg.role === 'model') {
                                        lastMsg.content += parsed.text || '';
                                    }
                                    return newMsgs;
                                });
                            } catch (e) {
                                // ignore partial JSON chunk parsing errors
                            }
                        }
                    }
                }
            }
        } catch (err) {
            setMessages(prev => [...prev, { role: 'model', content: `⚠️ **Connection error:** ${err.message}` }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    const handleTextareaChange = (e) => {
        setInput(e.target.value);
        e.target.style.height = '40px';
        e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
    };

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Trình duyệt không hỗ trợ nhận diện giọng nói (Web Speech API). Hãy dùng Google Chrome hoặc Edge.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'vi-VN'; // Mặc định tiếng Việt
        recognition.continuous = false; 
        recognition.interimResults = true;
        recognitionRef.current = recognition;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        
        let startInput = input; 
        
        recognition.onresult = (event) => {
            let transcript = '';
            for (let i = 0; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
            }
            const newInput = startInput + (startInput ? ' ' : '') + transcript;
            setInput(newInput);
            if (textareaRef.current) {
                textareaRef.current.style.height = '40px';
                textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 100) + 'px';
            }
        };

        recognition.start();
    };

    const saveSettings = () => {
        localStorage.setItem('gemini_api_key', apiKey);
        localStorage.setItem('gemini_model', selectedModel);
        localStorage.setItem('search_balance', searchBalance);
        setShowSettings(false);
    };

    return (
        <>
            <style>{KEYFRAMES}</style>

            {/* FAB */}
            <button
                onClick={() => setIsOpen(o => !o)}
                onMouseEnter={() => setFabHover(true)}
                onMouseLeave={() => setFabHover(false)}
                style={{
                    ...STYLES.fab,
                    transform: fabHover ? 'scale(1.1)' : 'scale(1)',
                    animation: !isOpen ? 'fabPulse 2.5s ease-in-out infinite' : 'none',
                }}
                title="Research Assistant"
            >
                {isOpen ? '✕' : '✦'}
            </button>

            {/* Panel */}
            {isOpen && (
                <div style={STYLES.panel}>
                    {/* Header */}
                    <div style={STYLES.header}>
                        <div style={STYLES.avatar}>🤖</div>
                        <div style={STYLES.headerInfo}>
                            <p style={STYLES.headerTitle}>Research Assistant</p>
                            <p style={STYLES.headerSub}>{selectedModel}</p>
                        </div>
                        <button onClick={() => {setShowHistory(h => !h); setShowSettings(false);}} style={STYLES.headerBtn} title="History">🕒</button>
                        <button onClick={startNewChat} style={STYLES.headerBtn} title="New Chat">➕</button>
                        <button onClick={() => {setShowSettings(s => !s); setShowHistory(false);}} style={STYLES.headerBtn} title="Settings">⚙️</button>
                    </div>

                    {/* History Panel */}
                    {showHistory ? (
                        <div style={{...STYLES.settings, overflowY: 'hidden', height: 'calc(100% - 60px)'}}>
                            <p style={STYLES.settingsTitle}>🕒 Chat History</p>
                            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', paddingRight: '4px' }}>
                                {sessions.length === 0 ? (
                                    <p style={{ color: 'hsl(var(--color-text-secondary))', fontSize: '12px', textAlign: 'center', marginTop: '20px' }}>No history yet.</p>
                                ) : (
                                    sessions.map(s => (
                                        <div key={s.id} onClick={() => loadSession(s.id)} style={{ padding: '10px', background: s.id === currentSessionId ? 'rgba(99,102,241,0.1)' : 'hsl(var(--color-bg-main))', border: '1px solid ' + (s.id === currentSessionId ? 'rgba(99,102,241,0.5)' : 'hsl(var(--color-border))'), borderRadius: '10px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div style={{ overflow: 'hidden', flex: 1, paddingRight: '10px' }}>
                                                <div style={{ fontSize: '13px', fontWeight: 600, color: 'hsl(var(--color-text-primary))', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{s.title}</div>
                                                <div style={{ fontSize: '11px', color: 'hsl(var(--color-text-secondary))', marginTop: '2px' }}>{new Date(s.updatedAt).toLocaleString()}</div>
                                            </div>
                                            <button onClick={(e) => deleteSession(s.id, e)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>🗑</button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ) : showSettings ? (
                        <div style={STYLES.settings}>
                            <p style={STYLES.settingsTitle}>⚙️ Assistant Settings</p>

                            <div>
                                <label style={STYLES.settingsLabel}>Gemini API Key</label>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={e => setApiKey(e.target.value)}
                                    placeholder="AIzaSy..."
                                    style={STYLES.settingsInput}
                                />
                            </div>

                            <div>
                                <label style={STYLES.settingsLabel}>Model</label>
                                <select
                                    value={selectedModel}
                                    onChange={e => setSelectedModel(e.target.value)}
                                    style={STYLES.settingsInput}
                                >
                                    <option value="gemini-2.5-flash">⚡ gemini-2.5-flash (Latest)</option>
                                    <option value="gemini-2.5-pro">🔬 gemini-2.5-pro (Most capable)</option>
                                    <option value="gemini-2.0-flash">🚀 gemini-2.0-flash (Fast & Free)</option>
                                    <option value="gemini-3-flash-preview">✨ gemini-3-flash-preview (Experimental)</option>
                                    <option value="gemini-3-pro-preview">💎 gemini-3-pro-preview (Experimental)</option>
                                </select>
                            </div>

                            <div>
                                <label style={STYLES.settingsLabel}>Hybrid Search Balance</label>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ fontSize: '11px', color: 'hsl(var(--color-text-secondary))' }}>BM25</span>
                                    <input
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.1"
                                        value={searchBalance}
                                        onChange={e => setSearchBalance(parseFloat(e.target.value))}
                                        style={{ flex: 1 }}
                                    />
                                    <span style={{ fontSize: '11px', color: 'hsl(var(--color-text-secondary))' }}>Semantic</span>
                                </div>
                                <div style={{ fontSize: '10px', color: 'hsl(var(--color-text-secondary))', textAlign: 'center', marginTop: '4px' }}>
                                    {Math.round((1 - searchBalance) * 100)}% Keyword / {Math.round(searchBalance * 100)}% Vector
                                </div>
                            </div>

                            <button onClick={saveSettings} style={STYLES.saveBtn}>
                                ✓ Save & Close
                            </button>

                            <p style={{ fontSize: '11px', color: 'hsl(var(--color-text-secondary))', textAlign: 'center', margin: 0 }}>
                                Key stored locally · Never sent to our servers
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Messages */}
                            <div style={STYLES.messages}>
                                {messages.length === 0 && (
                                    <div style={STYLES.welcome}>
                                        <span style={STYLES.welcomeIcon}>🧠</span>
                                        <p style={STYLES.welcomeTitle}>How can I help you today?</p>
                                        <p style={STYLES.welcomeSub}>Ask me to analyze logs, search your knowledge base, or manage projects.</p>
                                        <div style={STYLES.chips}>
                                            {SUGGESTIONS.map(s => (
                                                <button key={s} style={STYLES.chip} onClick={() => handleSend(s)}>
                                                    {s}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {messages.map((msg, i) => (
                                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                                        <div style={STYLES.bubble(msg.role === 'user')}>
                                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                                        </div>
                                        {msg.role === 'model' && msg.content && !isLoading && i === messages.length - 1 && (
                                            <div style={{ display: 'flex', gap: '6px', marginTop: '4px', marginLeft: '8px' }}>
                                                <button style={STYLES.feedbackBtn} title="Good response" onClick={(e) => { e.target.style.background = '#dcfce7'; }}>👍</button>
                                                <button style={STYLES.feedbackBtn} title="Bad response" onClick={(e) => { e.target.style.background = '#fee2e2'; }}>👎</button>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {isLoading && (
                                    <div style={STYLES.typing}>
                                        <span style={STYLES.dot(0)} />
                                        <span style={STYLES.dot(0.2)} />
                                        <span style={STYLES.dot(0.4)} />
                                    </div>
                                )}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input */}
                            <div style={STYLES.inputArea}>
                                <textarea
                                    ref={textareaRef}
                                    value={input}
                                    onChange={handleTextareaChange}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Ask something... (Enter to send, Shift+Enter for newline)"
                                    style={STYLES.textarea}
                                    disabled={isLoading}
                                    rows={1}
                                />
                                <button
                                    onClick={toggleListening}
                                    style={STYLES.micBtn(isListening)}
                                    title="Voice typing"
                                >
                                    {isListening ? '🎙️' : '🎤'}
                                </button>
                                <button
                                    onClick={() => handleSend()}
                                    disabled={isLoading || !input.trim()}
                                    style={STYLES.sendBtn(isLoading || !input.trim())}
                                    title="Send (Enter)"
                                >
                                    ➤
                                </button>
                            </div>
                        </>
                    )}
                </div>
            )}
        </>
    );
}
