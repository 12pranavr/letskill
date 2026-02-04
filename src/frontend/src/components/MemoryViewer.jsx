import { useEffect, useState } from 'react';
import '../styles/MemoryViewer.css';

export default function MemoryViewer() {
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchMemory();
    }, []);

    const fetchMemory = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/memory?limit=5');
            const data = await response.json();
            setSessions(data.sessions || []);
        } catch (error) {
            console.error('Failed to fetch memory:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleClearMemory = async () => {
        if (confirm('Are you sure you want to clear all memory?')) {
            try {
                await fetch('http://localhost:5000/api/memory/clear', { method: 'POST' });
                setSessions([]);
            } catch (error) {
                console.error('Failed to clear memory:', error);
            }
        }
    };

    return (
        <div className="memory-viewer glass-lg">
            <div className="memory-header">
                <h3 className="memory-title gradient-text">Recent Commands</h3>
                <button className="btn btn-secondary btn-sm" onClick={handleClearMemory}>
                    Clear
                </button>
            </div>

            <div className="memory-list">
                {loading ? (
                    <div className="memory-loading">
                        <div className="shimmer">Loading...</div>
                    </div>
                ) : sessions.length === 0 ? (
                    <div className="memory-empty">
                        <p>No command history yet</p>
                    </div>
                ) : (
                    sessions.map((session, index) => (
                        <div key={index} className="memory-item glass-hover fade-in">
                            <div className="memory-command">{session.command}</div>
                            <div className="memory-meta">
                                <span className={`badge ${session.mode === 'COMMAND' ? 'badge-command' : 'badge-chat'}`}>
                                    {session.mode}
                                </span>
                                <span className="memory-time">
                                    {new Date(session.timestamp).toLocaleTimeString()}
                                </span>
                                {session.success !== undefined && (
                                    <span className={`badge ${session.success ? 'badge-success' : 'badge-danger'}`}>
                                        {session.success ? 'Success' : 'Failed'}
                                    </span>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
