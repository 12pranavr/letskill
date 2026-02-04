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
        <div className="command-input-container glass">
            <form onSubmit={handleSubmit} className="command-form">
                <div className="input-wrapper">
                    <div className="input-icon">⚡</div>
                    <input
                        type="text"
                        value={command}
                        onChange={(e) => setCommand(e.target.value)}
                        placeholder="Enter command: open Chrome, create folder, organize files..."
                        className="command-input input"
                        disabled={disabled}
                        autoFocus
                    />
                    <button
                        type="submit"
                        className="btn btn-primary submit-btn"
                        disabled={disabled || !command.trim()}
                    >
                        Execute
                    </button>
                </div>
            </form>

            <div className="quick-commands">
                <span className="quick-label">Quick:</span>
                <button
                    className="quick-btn glass-hover"
                    onClick={() => setCommand('get system info')}
                    disabled={disabled}
                >
                    System Info
                </button>
                <button
                    className="quick-btn glass-hover"
                    onClick={() => setCommand('list directory ~/Desktop')}
                    disabled={disabled}
                >
                    List Desktop
                </button>
                <button
                    className="quick-btn glass-hover"
                    onClick={() => setCommand('get running processes')}
                    disabled={disabled}
                >
                    Processes
                </button>
            </div>
        </div>
    );
}
