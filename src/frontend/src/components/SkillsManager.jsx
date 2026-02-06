import React, { useState, useEffect } from 'react';
import './SkillsManager.css';

const SkillsManager = () => {
    const [skills, setSkills] = useState([]);
    const [installInput, setInstallInput] = useState('');
    const [searchInput, setSearchInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [installing, setInstalling] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        fetchSkills();
    }, []);

    const fetchSkills = async () => {
        setLoading(true);
        try {
            const res = await fetch('http://localhost:5000/api/skills');
            const data = await res.json();
            if (data.success) {
                setSkills(data.skills || []);
            }
        } catch (err) {
            setError('Failed to load skills');
        } finally {
            setLoading(false);
        }
    };

    const handleInstall = async (skillPathToInstall) => {
        const path = skillPathToInstall || installInput;
        if (!path) return;

        setInstalling(true);
        setError('');
        setSuccess('');

        try {
            const res = await fetch('http://localhost:5000/api/skills/install', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ skillPath: path })
            });
            const data = await res.json();

            if (data.success) {
                setSuccess(`Installed: ${data.skill.name}`);
                setInstallInput('');
                fetchSkills();
            } else {
                setError(data.message || 'Installation failed');
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setInstalling(false);
        }
    };

    const handleRemove = async (skillPath) => {
        if (!confirm('Remove this skill?')) return;
        try {
            const res = await fetch(`http://localhost:5000/api/skills/${encodeURIComponent(skillPath)}`, {
                method: 'DELETE'
            });
            if ((await res.json()).success) fetchSkills();
        } catch (err) {
            setError('Failed to remove skill');
        }
    };

    const filteredSkills = skills.filter(skill =>
        skill.name.toLowerCase().includes(searchInput.toLowerCase()) ||
        skill.description?.toLowerCase().includes(searchInput.toLowerCase())
    );

    return (
        <div className="skills-manager fade-in">
            <header className="skills-header">
                <div className="header-title">
                    <h2>Skills</h2>
                    <p>Extend Monk's capabilities with custom skills</p>
                    <p className="skills-note">
                        Browse available skills at <a href="https://skills.sh/" target="_blank" rel="noopener noreferrer" className="skills-link">skills.sh</a>
                    </p>
                </div>
                <div className="search-wrapper">
                    <span className="search-icon">📿</span>
                    <input
                        type="text"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search installed skills..."
                        className="skill-search-input"
                    />
                </div>
            </header>

            <div className="skills-actions glass">
                <div className="install-bar">
                    <input
                        type="text"
                        value={installInput}
                        onChange={(e) => setInstallInput(e.target.value)}
                        placeholder="npx skills add https://github.com/softaworks/agent-toolkit --skill commit-work"
                        disabled={installing}
                    />
                    <button
                        onClick={() => handleInstall()}
                        disabled={installing || !installInput}
                        className="install-btn"
                    >
                        {installing ? 'Downloading...' : 'Install'}
                    </button>
                </div>

                <div className="quick-suggestions">
                    <span>Popular:</span>
                    <button onClick={() => handleInstall('browser-use/browser-use')}>Browser</button>
                    <button onClick={() => handleInstall('modelcontextprotocol/servers/brave-search')}>Search</button>
                </div>
            </div>

            {error && <div className="status-msg error">{error}</div>}
            {success && <div className="status-msg success">{success}</div>}

            <div className="skills-grid">
                {loading ? (
                    <div className="skills-loading">Syncing skills...</div>
                ) : filteredSkills.length === 0 ? (
                    <div className="skills-empty">
                        <div className="icon">📦</div>
                        <p>No skills found. Install one above.</p>
                    </div>
                ) : (
                    filteredSkills.map(skill => (
                        <div key={skill.path} className="skill-card glass fade-up">
                            <div className="card-header">
                                <h4>{skill?.name || skill.path}</h4>
                                <button onClick={() => handleRemove(skill.path)} className="card-action">✕</button>
                            </div>
                            <p className="card-desc">{skill?.description || 'No description provided.'}</p>
                            <div className="card-triggers">
                                {skill?.triggers?.slice(0, 4).map(t => (
                                    <span key={t} className="trigger-tag">#{t}</span>
                                ))}
                            </div>
                            <div className="card-meta">{skill.path}</div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default SkillsManager;
