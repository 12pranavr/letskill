import { useState } from 'react';
import '../styles/CommandInput.css';

export default function CommandInput({ onSubmit, disabled }) {
    const [command, setCommand] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        if (command.trim() && !disabled) {
            onSubmit(command);
            setCommand('');
        }
    };

    return (
        <div className="command-bar-wrapper">
            <form onSubmit={handleSubmit} className="command-bar glass">
                <div className="bar-icon">⛩️</div>
                <input
                    type="text"
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    placeholder="Tell Monk what to do..."
                    className="bar-input"
                    disabled={disabled}
                    autoFocus
                />
                <button
                    type="submit"
                    className="bar-submit-btn"
                    disabled={disabled || !command.trim()}
                >
                    {disabled ? '...' : 'Run'}
                </button>
            </form>

            <div className="quick-actions">
                <button className="chip glass" onClick={() => setCommand('get system info')}>
                    🖥️ System Info
                </button>
                <button className="chip glass" onClick={() => setCommand('list directory ~/Desktop')}>
                    📂 List Files
                </button>
                <button className="chip glass" onClick={() => setCommand('check running processes')}>
                    ⚙️ Processes
                </button>
            </div>
        </div>
    );
}
