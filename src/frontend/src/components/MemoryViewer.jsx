import React, { useState, useEffect } from 'react';
import './MemoryViewer.css';

const MemoryViewer = () => {
    const [memory, setMemory] = useState({});

    useEffect(() => {
        fetchMemory();
        const interval = setInterval(fetchMemory, 5000);
        return () => clearInterval(interval);
    }, []);

    const fetchMemory = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/context');
            const data = await res.json();
            if (data.success) setMemory(data.memory || {});
        } catch (err) { }
    };

    const renderList = (items) => {
        if (!items || items.length === 0) return <span className="placeholder">None yet</span>;
        return (
            <div className="list-items">
                {items.map((item, i) => (
                    <span key={i} className="list-tag">{item}</span>
                ))}
            </div>
        );
    };

    return (
        <aside className="memory-viewer glass">
            <h3 className="sidebar-title">SYSTEM CONTEXT</h3>

            <div className="memory-block">
                <h4>ACTIVE SESSION</h4>
                <div className="memory-item">
                    <span className="label">Mode</span>
                    <span className="value status-badge">{memory.systemState?.mode || 'IDLE'}</span>
                </div>
                <div className="memory-item">
                    <span className="label">ID</span>
                    <span className="value">{memory.systemState?.sessionId || 'default'}</span>
                </div>
            </div>

            {memory.userProfile && (
                <>
                    <div className="memory-block">
                        <h4>PROFILE</h4>
                        {memory.userProfile.name && (
                            <div className="memory-item">
                                <span className="label">Name</span>
                                <span className="value">{memory.userProfile.name.name || memory.userProfile.name}</span>
                            </div>
                        )}
                        <div className="memory-item">
                            <span className="label">Timezone</span>
                            <span className="value">{memory.userProfile.timezone}</span>
                        </div>
                    </div>

                    {memory.userProfile.favorites && Object.values(memory.userProfile.favorites).some(arr => arr?.length > 0) && (
                        <div className="memory-block">
                            <h4>FAVORITES</h4>
                            {memory.userProfile.favorites.music?.length > 0 && (
                                <div className="fav-category">
                                    <span className="fav-label">🎵 Music</span>
                                    {renderList(memory.userProfile.favorites.music)}
                                </div>
                            )}
                            {memory.userProfile.favorites.food?.length > 0 && (
                                <div className="fav-category">
                                    <span className="fav-label">🍕 Food</span>
                                    {renderList(memory.userProfile.favorites.food)}
                                </div>
                            )}
                            {memory.userProfile.favorites.apps?.length > 0 && (
                                <div className="fav-category">
                                    <span className="fav-label">📱 Apps</span>
                                    {renderList(memory.userProfile.favorites.apps)}
                                </div>
                            )}
                            {memory.userProfile.favorites.places?.length > 0 && (
                                <div className="fav-category">
                                    <span className="fav-label">📍 Places</span>
                                    {renderList(memory.userProfile.favorites.places)}
                                </div>
                            )}
                        </div>
                    )}

                    {memory.userProfile.interests?.length > 0 && (
                        <div className="memory-block">
                            <h4>INTERESTS</h4>
                            {renderList(memory.userProfile.interests)}
                        </div>
                    )}

                    {memory.userProfile.interactionStats && (
                        <div className="memory-block">
                            <h4>STATS</h4>
                            <div className="memory-item">
                                <span className="label">Commands</span>
                                <span className="value">{memory.userProfile.interactionStats.totalCommands || 0}</span>
                            </div>
                            {memory.userProfile.interactionStats.lastActive && (
                                <div className="memory-item">
                                    <span className="label">Last Active</span>
                                    <span className="value">{new Date(memory.userProfile.interactionStats.lastActive).toLocaleString()}</span>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            <div className="memory-block">
                <h4>REMINDERS ({memory.reminders?.length || 0})</h4>
                {memory.reminders && memory.reminders.length > 0 ? (
                    <div className="reminders-list">
                        {memory.reminders.map((r, i) => (
                            <div key={i} className="reminder-card">
                                <div className="time">{new Date(r.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                <div className="msg">{r.message}</div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="placeholder">No active reminders</div>
                )}
            </div>
        </aside>
    );
};

export default MemoryViewer;
