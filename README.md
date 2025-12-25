# Miyori CyberTerminal Client

A vibecoded slop Electron terminal client for the Miyori AI project.
No human has ever looked at a single line of this code. Abandon all hope ye who enter here.

## Features

- **Cyberpunk UI**: Green-on-black terminal aesthetic with glowing effects
- **Real-time Communication**: SSE streaming for instant response updates
- **Status Indicators**: Visual feedback for connection and system state
- **Interrupt Support**: Send new inputs even during audio playback
- **Auto-reconnection**: Automatically reconnects if connection is lost

## Installation

1. Navigate to the client directory:
   ```bash
   cd src/miyori/clients/cyberterminal
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Usage

1. Ensure the Miyori server is running (it reads config from `config.json`)

2. Start the client:
   ```bash
   npm start
   ```

3. For development with hot reload:
   ```bash
   npm run dev
   ```

## Controls

- **Enter**: Submit input
- **Input is disabled** when system is processing
- **Input stays enabled** during audio playback (allows interrupts)
- **Red status dot**: Disconnected
- **Green status dot**: Connected and ready
- **Yellow status dot**: Processing
- **Blue status dot**: Speaking

## API Integration

The client automatically reads server configuration from `config.json` in the project root and connects to:
- **Server URL**: `http://{host}:{port}` (from config.json)
- **Endpoints**: `/input`, `/status`, `/stream`

## Building

For production build:
```bash
npm run build
```

This creates optimized files in the `dist/` directory.

## Architecture

- **Electron Main Process**: `main.js` - Window management
- **React Renderer**: `src/App.js` - UI and state management
- **API Client**: `src/MiyoriClient.js` - Server communication
- **Styling**: `src/styles.css` - Cyberpunk theme

## Troubleshooting

- **Connection Issues**: Ensure Miyori server is running and accessible
- **Build Errors**: Run `npm install` to ensure all dependencies are installed
- **Port Issues**: Check `config.json` for correct server port (default: 8000)
