import { useState, useEffect } from 'react';
import CommandInput from './components/CommandInput';
import ExecutionPanel from './components/ExecutionPanel';
import PermissionDialog from './components/PermissionDialog';
import MemoryViewer from './components/MemoryViewer';
import SkillsManager from './components/SkillsManager';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('chat');
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('');
  const [steps, setSteps] = useState([]);
  const [message, setMessage] = useState('');
  const [permissionData, setPermissionData] = useState(null);
  const [pendingTools, setPendingTools] = useState([]);
  const [sessionId, setSessionId] = useState('default');
  const [executing, setExecuting] = useState(false);

  // Theme State
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  // Apply Theme Effect
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // WebSocket connection for real-time updates
  useEffect(() => {
    const ws = new WebSocket('ws://localhost:5000');
    let isConnected = false;

    ws.onopen = () => {
      isConnected = true;
      console.log('✓ WebSocket connected');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'status') {
        setStatus(data.message);
      } else if (data.type === 'execution_complete') {
        setStatus('');
        setSteps(data.results);
        setMessage(data.message);
        setExecuting(false);
      }
    };

    ws.onerror = (error) => {
      // Only log errors if we were actually connected (not StrictMode unmount)
      if (isConnected) {
        console.error('WebSocket error:', error);
      }
    };

    ws.onclose = () => {
      // Only log closure if we were connected (suppress StrictMode cleanup logs)
      if (isConnected) {
        console.log('WebSocket disconnected');
      }
    };

    return () => {
      isConnected = false;
      ws.close();
    };
  }, []);

  const handleCommandSubmit = async (command) => {
    setExecuting(true);
    setStatus('Processing command...');
    setSteps([]);
    setMessage('');
    setPermissionData(null);

    try {
      const response = await fetch('http://localhost:5000/api/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, sessionId })
      });

      const data = await response.json();

      if (data.requiresApproval) {
        setPermissionData(data.permissionData);
        setPendingTools(data.pendingTools);
        setStatus('');
      } else if (data.mode === 'CHAT') {
        setMode('CHAT');
        setMessage(data.message);
        setStatus('');
        setExecuting(false);
      } else {
        setMode('COMMAND');
        setSteps(data.steps || []);
        setMessage(data.message);
        setStatus('');
        setExecuting(false);
      }
    } catch (error) {
      console.error('Command execution error:', error);
      setStatus('');
      setMessage(`Error: ${error.message}`);
      setExecuting(false);
    }
  };

  const handleApprove = async (cacheKey) => {
    setExecuting(true);
    setPermissionData(null);
    setStatus('Executing approved action...');

    try {
      const response = await fetch('http://localhost:5000/api/permission/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cacheKey,
          approved: true,
          pendingTools,
          sessionId
        })
      });

      const data = await response.json();

      setMode('COMMAND');
      setSteps(data.steps || []);
      setMessage(data.message);
      setStatus('');
      setExecuting(false);
    } catch (error) {
      console.error('Approval error:', error);
      setMessage(`Error: ${error.message}`);
      setStatus('');
      setExecuting(false);
    }
  };

  const handleDeny = async (cacheKey) => {
    setPermissionData(null);
    setMessage('Operation denied by user.');
    setExecuting(false);

    await fetch('http://localhost:5000/api/permission/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cacheKey, approved: false })
    });
  };

  return (
    <div className="app">
      <div className="app-header fade-in">
        <h1 className="app-title">
          <span className="logo-icon">☯</span>
          <span className="gradient-text">Monk</span>
          <span className="neon-text">by Gemini</span>
        </h1>
        <p className="app-subtitle">AI-Powered Autonomous Agent</p>

        <div className="header-controls" style={{ marginLeft: 'auto', display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button className="theme-toggle glass" onClick={toggleTheme} title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="tab-navigation">
          <button
            className={activeTab === 'chat' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setActiveTab('chat')}
          >
            <span className="tab-icon">⛩️</span>
            Chat
          </button>
          <button
            className={activeTab === 'skills' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setActiveTab('skills')}
          >
            <span className="tab-icon">📿</span>
            Skills
          </button>
          <button
            className={activeTab === 'memory' ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setActiveTab('memory')}
          >
            <span className="tab-icon">☯</span>
            Memory
          </button>
        </div>
      </div>

      <div className="app-content">
        {activeTab === 'chat' ? (
          <>
            <div className="main-section">
              <CommandInput onSubmit={handleCommandSubmit} disabled={executing} />
              <ExecutionPanel
                status={status}
                mode={mode}
                steps={steps}
                message={message}
              />
            </div>

            <aside className="sidebar">
              <MemoryViewer />
            </aside>
          </>
        ) : activeTab === 'skills' ? (
          <SkillsManager />
        ) : (
          <MemoryViewer />
        )}
      </div>

      <PermissionDialog
        permissionData={permissionData}
        onApprove={handleApprove}
        onDeny={handleDeny}
      />
    </div>
  );
}

export default App;
