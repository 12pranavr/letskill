import { useEffect, useRef } from 'react';
import '../styles/ExecutionPanel.css';

export default function ExecutionPanel({ status, mode, steps, message }) {
    const panelRef = useRef(null);

    useEffect(() => {
        if (panelRef.current) {
            panelRef.current.scrollTop = panelRef.current.scrollHeight;
        }
    }, [steps]);

    return (
        <div className="execution-panel glass-lg">
            <div className="panel-header">
                <h2 className="panel-title gradient-text">Execution Status</h2>
                {mode && (
                    <span className={`badge ${mode === 'COMMAND' ? 'badge-command' : 'badge-chat'}`}>
                        {mode} MODE
                    </span>
                )}
            </div>

            <div className="panel-content" ref={panelRef}>
                {status && (
                    <div className="status-message fade-in">
                        <div className="status-icon shimmer">⚙️</div>
                        <span>{status}</span>
                    </div>
                )}

                {steps && steps.length > 0 && (
                    <div className="steps-list">
                        {steps.map((step, index) => (
                            <div
                                key={index}
                                className={`step-item glass-hover fade-in ${step.success ? 'step-success' : 'step-error'}`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className="step-icon">
                                    {step.success ? '✓' : '✗'}
                                </div>
                                <div className="step-content">
                                    <div className="step-tool">{step.toolName}</div>
                                    <div className="step-message">{step.message}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {message && (
                    <div className="final-message glass neon-glow fade-in">
                        <div className="message-icon">🤖</div>
                        <div className="message-text">{message}</div>
                    </div>
                )}

                {!status && !steps && !message && (
                    <div className="empty-state">
                        <div className="empty-icon">🚀</div>
                        <p>Ready to execute commands...</p>
                        <p className="empty-subtitle">Enter a command to get started</p>
                    </div>
                )}
            </div>
        </div>
    );
}
