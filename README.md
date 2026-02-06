# Monk by Gemini - AI-Powered Autonomous Agent

![Monk](https://img.shields.io/badge/AI-Gemini%203-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)

**Monk by Gemini** is an AI-powered autonomous agent with direct system control capabilities. Using Google's Gemini AI, it intelligently parses natural language commands and executes system operations through a beautiful minimalist dark UI.

## ✨ Features

- 🤖 **Intelligent Command Processing** - Powered by Gemini AI (gemini-2.0-flash-exp)
- 🛡️ **4-Level Permission System** - Protects against destructive actions
- 🎨 **Minimalist Dark UI** - Clean, modern design with frosted glass effects
- ⚡ **Real-time Updates** - WebSocket-powered live feedback
- 💾 **Persistent Memory** - Learns from command history
- 🔧 **System Tools** - File operations, app control, browser automation, and more

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- Windows OS (PowerShell support)
- Gemini API key

### Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd c:/Users/iampr/OneDrive/Desktop/letskill
   ```

2. **Install backend dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd src/frontend
   npm install
   cd ../..
   ```

4. **Environment configuration**  
   The `.env` file is already created with your API key:
   ```
   GEMINI_API_KEY=AIzaSyDZ_-ke1tDNDukXly7gN962c7Wb2mFb2BA
   GEMINI_MODEL=gemini-2.0-flash-exp
   PORT=5000
   ```

### Running the Application

**Option 1: Run both frontend and backend together**
```bash
npm run dev
```

**Option 2: Run separately**

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

Access the application at: **http://localhost:5174**

## 🎮 Usage

### Command Examples

**Application Control:**
- `open Chrome`
- `open Calculator`
- `close Notepad`
- `get running processes`

**File Operations:**
- `create a folder called Projects`
- `list directory ~/Desktop`
- `search files *.pdf in ~/Documents`
- `organize files in ~/Downloads`

**Browser Automation:**
- `open browser gmail.com`
- `search web Python tutorial`
- `download file https://example.com/file.pdf to ~/Downloads/file.pdf`

**System Information:**
- `get system info`
- `get clipboard`
- `set clipboard Hello World`

**Control Commands:**
- `stop` or `/stop` - Halt any ongoing execution immediately

### Chat Mode

Ask questions naturally:
- `what is the weather?`
- `how do I organize my files?`
- `explain what you can do`

## 🛡️ Permission System

Monk uses a 4-level permission system:

| Level | Risk | Behavior | Examples |
|-------|------|----------|----------|
| **0** | Safe | Auto-approve | Read files, list directories, get system info |
| **1** | Low | Requires approval | Create files, download, send messages |
| **2** | High | Requires approval with details | Delete files, kill processes |
| **3** | Blocked | Always denied | Format drives, delete system files |

## 🏗️ Architecture

```
Monk/
├── server.js                    # Express backend + WebSocket
├── src/
│   ├── ai/
│   │   ├── gemini-client.js     # Gemini API integration
│   │   └── prompt-templates.js  # System prompts
│   ├── tools/
│   │   ├── registry.js          # Tool definitions
│   │   ├── executor.js          # Tool execution engine
│   │   ├── applications.js      # App control tools
│   │   ├── file-system.js       # File operations
│   │   ├── browser.js           # Browser automation
│   │   └── system-info.js       # System information
│   ├── security/
│   │   └── permission-manager.js # Permission system
│   ├── memory/
│   │   ├── context-manager.js    # Memory storage
│   │   └── memory-store.json     # Persistent data
│   └── frontend/
│       ├── src/
│       │   ├── App.jsx           # Main application
│       │   ├── components/       # UI components
│       │   └── styles/           # Minimalist CSS
│       └── index.html
└── package.json
```

## 🎨 Minimalist Design  

The UI features:
- ✨ Frosted glass effects with backdrop blur
- � Pure black/gray color palette
- 🔤 Clean typography with monospace for technical content
- 💫 Subtle animations and transitions
- 📱 Fully responsive design

## 🔧 API Endpoints

### `POST /api/command`
Execute a command
```json
{
  "command": "open Chrome",
  "sessionId": "default"
}
```

### `POST /api/permission/approve`
Approve/deny permission request

### `GET /api/memory`
Get recent command history

### `POST /api/memory/clear`
Clear all memory

### `GET /api/tools`
List all available tools

### `GET /api/health`
Server health check

## 🤝 Contributing

Monk is designed for personal use. Feel free to customize and extend the tool set as needed.

## 📝 License

MIT License - feel free to use and modify as you wish.

## ⚠️ Important Notes

- **Security**: The `.env` file contains your API key. Never commit it to version control.
- **Windows Only**: Currently uses PowerShell commands (Windows-specific).
- **Safe Mode**: The permission system protects against destructive actions, but always review what you're approving.
- **API Costs**: Gemini API usage may incur costs depending on your plan.

## 🎯 Future Enhancements

- [ ] Email/messaging integration
- [ ] Voice input support
- [ ] Custom workflow automation
- [ ] Cross-platform support (MacOS, Linux)
- [ ] Plugin system for custom tools

---

**Monk by Gemini - Built with ❤️ using Gemini AI**
