import React, { useState, useEffect, useRef } from 'react';
import MiyoriClient from './MiyoriClient';

function App() {
  const [client] = useState(() => new MiyoriClient());
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [serverState, setServerState] = useState('idle');
  const [currentInput, setCurrentInput] = useState('');
  const [outputLines, setOutputLines] = useState([
    { type: 'system', content: 'Miyori CyberTerminal v1.0.0' },
    { type: 'system', content: 'Initializing connection...' },
    { type: 'system', content: '' }
  ]);
  const [isInputEnabled, setIsInputEnabled] = useState(false);
  const outputRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize connection on mount
  useEffect(() => {
    // Connect to SSE stream
    client.connectStream(handleStateChange, handleResponseChunk);

    // Check initial status
    checkServerStatus();

    return () => {
      client.disconnect();
    };
  }, []);

  // Auto-scroll output to bottom
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [outputLines]);

  // Focus input when enabled
  useEffect(() => {
    if (isInputEnabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isInputEnabled]);

  const checkServerStatus = async () => {
    try {
      const status = await client.getStatus();
      setServerState(status.state || 'idle');
      updateConnectionStatus('connected');
      addOutputLine('system', `Connected to Miyori server at ${client.getConnectionStatus().serverUrl}`);
    } catch (error) {
      updateConnectionStatus('disconnected');
      addOutputLine('error', 'Failed to connect to Miyori server. Please ensure the server is running.');
    }
  };

  const updateConnectionStatus = (status) => {
    setConnectionStatus(status);
  };

  const handleStateChange = (state) => {
    if (state === 'connected' || state === 'disconnected') {
      updateConnectionStatus(state);
      return;
    }

    // Server state changes
    setServerState(state);

    switch (state) {
      case 'idle':
        setIsInputEnabled(true);
        addOutputLine('system', '[SYSTEM READY]');
        break;
      case 'processing':
        setIsInputEnabled(false);
        addOutputLine('system', '[PROCESSING QUERY]');
        break;
      case 'speaking':
        setIsInputEnabled(true); // Allow interrupts
        addOutputLine('system', '[AUDIO OUTPUT ACTIVE]');
        break;
      default:
        break;
    }
  };

  const handleResponseChunk = (chunk) => {
    addOutputLine('response', chunk);
  };

  const addOutputLine = (type, content) => {
    const timestamp = new Date().toLocaleTimeString();
    const line = {
      type,
      content,
      timestamp,
      id: Date.now() + Math.random()
    };

    setOutputLines(prev => [...prev, line]);
  };

  const handleInputSubmit = async (e) => {
    e.preventDefault();

    const input = currentInput.trim();
    if (!input) return;

    // Add user input to output
    addOutputLine('prompt', `> ${input}`);

    try {
      await client.submitInput(input);
      setCurrentInput('');
    } catch (error) {
      if (error.message === 'BUSY') {
        addOutputLine('error', '[SYSTEM BUSY] Please wait for current operation to complete.');
        // Keep the input for retry
      } else {
        addOutputLine('error', `[CONNECTION ERROR] ${error.message}`);
        updateConnectionStatus('disconnected');
      }
    }
  };

  const handleInputChange = (e) => {
    setCurrentInput(e.target.value);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      handleInputSubmit(e);
    }
  };

  const getStatusDotClass = () => {
    if (connectionStatus === 'connected') {
      if (serverState === 'processing') return 'processing';
      if (serverState === 'speaking') return 'speaking';
      return 'connected';
    }
    return '';
  };

  return (
    <div className="terminal">
      <div className="header">
        <div className="title glow">MIYORI CYBERTERMINAL</div>
        <div className="status-indicator">
          <span>STATUS: {serverState.toUpperCase()}</span>
          <div className={`status-dot ${getStatusDotClass()}`}></div>
        </div>
      </div>

      <div className="output-area" ref={outputRef}>
        {outputLines.map((line) => (
          <div key={line.id} className={`output-line ${line.type}`}>
            {line.type === 'prompt' && line.content}
            {line.type === 'response' && line.content}
            {line.type === 'system' && `[*] ${line.content}`}
            {line.type === 'error' && `[!] ${line.content}`}
          </div>
        ))}
      </div>

      <div className="input-area">
        <form onSubmit={handleInputSubmit} className="input-container">
          <span className="prompt-symbol">
            {isInputEnabled ? '>' : '|'}
          </span>
          <input
            ref={inputRef}
            type="text"
            className="input-field"
            value={currentInput}
            onChange={handleInputChange}
            onKeyPress={handleKeyPress}
            disabled={!isInputEnabled}
            placeholder={isInputEnabled ? "Enter your command..." : "System busy..."}
            spellCheck="false"
            autoComplete="off"
          />
          <button
            type="submit"
            className="submit-btn"
            disabled={!isInputEnabled || !currentInput.trim()}
          >
            SEND
          </button>
        </form>
      </div>
    </div>
  );
}

export default App;
