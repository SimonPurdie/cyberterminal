const fs = require('fs');
const path = require('path');

class MiyoriClient {
  constructor() {
    this.baseUrl = null;
    this.eventSource = null;
    this.onStateChange = null;
    this.onChunk = null;
    this.isConnected = false;
    this.loadConfig();
  }

  loadConfig() {
    try {
      // Load config from the project root (go up one directory from src/)
      const configPath = path.join(__dirname, '..', 'config.json');
      const configData = fs.readFileSync(configPath, 'utf8');
      const config = JSON.parse(configData);

      this.baseUrl = `http://${config.server.host}:${config.server.port}`;
      console.log('Loaded server config:', this.baseUrl);
    } catch (error) {
      console.error('Failed to load config:', error);
      // Fallback to default
      this.baseUrl = 'http://127.0.0.1:8000';
    }
  }

  async submitInput(text) {
    try {
      const response = await fetch(`${this.baseUrl}/input`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: text,
          source: 'text'
        })
      });

      if (!response.ok) {
        if (response.status === 423) {
          throw new Error('BUSY');
        }
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      if (error.message === 'BUSY') {
        throw error;
      }
      console.error('Input submission error:', error);
      throw new Error('CONNECTION_ERROR');
    }
  }

  async getStatus() {
    try {
      const response = await fetch(`${this.baseUrl}/status`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Status check error:', error);
      throw error;
    }
  }

  connectStream(onStateChange, onChunk) {
    this.onStateChange = onStateChange;
    this.onChunk = onChunk;

    try {
      this.eventSource = new EventSource(`${this.baseUrl}/stream`);

      this.eventSource.onopen = () => {
        console.log('SSE connection opened');
        this.isConnected = true;
        if (this.onStateChange) {
          this.onStateChange('connected');
        }
      };

      this.eventSource.onmessage = (event) => {
        // Handle generic messages if needed
        console.log('SSE message:', event);
      };

      this.eventSource.addEventListener('state', (event) => {
        console.log('State change:', event.data);
        if (this.onStateChange) {
          this.onStateChange(event.data);
        }
      });

      this.eventSource.addEventListener('chunk', (event) => {
        console.log('Response chunk:', event.data);
        if (this.onChunk) {
          this.onChunk(event.data);
        }
      });

      this.eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        this.isConnected = false;
        if (this.onStateChange) {
          this.onStateChange('disconnected');
        }

        // Auto-reconnect after 2 seconds
        setTimeout(() => {
          if (!this.isConnected) {
            console.log('Attempting to reconnect SSE...');
            this.connectStream(this.onStateChange, this.onChunk);
          }
        }, 2000);
      };

    } catch (error) {
      console.error('Failed to connect SSE:', error);
      this.isConnected = false;
      if (this.onStateChange) {
        this.onStateChange('disconnected');
      }
    }
  }

  disconnect() {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
      this.isConnected = false;
    }
  }

  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      serverUrl: this.baseUrl
    };
  }
}

export default MiyoriClient;
