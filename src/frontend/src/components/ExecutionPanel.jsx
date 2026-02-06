import React, { useEffect, useRef } from 'react';
import './ExecutionPanel.css';

const ExecutionPanel = ({ steps, status, mode, message }) => {
    const scrollRef = useRef(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [steps, status]);

    if (mode === 'CHAT' && !status && !steps?.length) {
        return (
            <div className="execution-panel chat-mode fade-in">
                <div className="chat-bubble ai">
                    <div className="avatar">🧘</div>
                    <div className="bubble-content">{message || "Monk is ready. What would you like me to do?"}</div>
                </div>
            </div>
        );
    }

    if (!steps?.length && !status && !message) {
        return (
            <div className="execution-panel empty fade-in">
                <div className="empty-content">
                    <div className="pulse-ring"></div>
                    <p>Awaiting Instructions</p>
                </div>
            </div>
        )
    }

    return (
        <div className="execution-panel fade-in" ref={scrollRef}>
            <header className="panel-header">
                <span className="status-dot"></span>
                <h3>{mode === 'PLANNING' ? 'PLANNING SEQUENCE' : 'EXECUTION LOG'}</h3>
            </header>

            <div className="log-stream">
                {steps.map((step, index) => (
                    <div key={index} className={`log-entry ${step.success ? 'success' : 'pending'} fade-up`} style={{ animationDelay: `${index * 0.05}s` }}>
                        <div className="log-timestamp">
                            {step.timestamp ? new Date(step.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) : '00:00:00'}
                        </div>
                        <div className="log-line">
                            <span className="log-tool">[{step.toolName || step.tool || step.name}]</span>
                            <span className="log-message">
                                {typeof step.result === 'string' ? step.result : JSON.stringify(step.result)}
                            </span>
                        </div>
                        <div className="log-status">{step.success ? '✓' : '...'}</div>
                    </div>
                ))}

                {status && (
                    <div className="log-entry active-status">
                        <span className="typing-indicator">
                            <span></span><span></span><span></span>
                        </span>
                        <span className="scrolling-text">{status}</span>
                    </div>
                )}

                {message && mode !== 'CHAT' && !status && (
                    <div className="log-summary fade-in">
                        <div className="summary-icon">ℹ️</div>
                        <div className="summary-text">{message}</div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ExecutionPanel;
