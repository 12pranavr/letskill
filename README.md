# Monk by Gemini - AI-Powered Autonomous Agent

![Monk](https://img.shields.io/badge/AI-Gemini%203%20Flash-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)

**Monk** is a next-generation autonomous agent capable of controlling your computer, automating browsing, and managing your digital life. Powered by Google's **Gemini 3 Flash**, it features sub-second latency for system controls and a beautiful, adaptive UI.

## ✨ Key Features

### 🖥️ Advanced Computer Control
- **Full Mouse & Keyboard**: Clicks, types, drags, and utilizes shortcuts with human-like precision. 
- **Smart Routing**: Commands like "Volume up" or "Open Calculator" execute instantly (<1s latency).
- **Window Management**: Switch apps, minimize windows, and retrieve active window titles.

### 👁️ Universal Vision
- **Screen Understanding**: Monk can *see* your screen to find buttons, read text, and navigate complex UIs.
- **Visual Verification**: Takes screenshots to confirm actions or analyze errors.

### 🧠 Adaptive Memory & Skills
- **Skills System**: Extensible via `npx skills`. Install community skills easily.
- **WhatsApp Integration**: Send messages automatically via Edge browser automation.
- **Deep Memory**: Remembers your timezone (**IST**), favorites, habits, and past conversations.
- **Scheduler**: Set reminders ("Remind me to check running processes at 5 PM").

### 🎨 Modern UI
- **Dual Theme**: Toggle between **Dark Mode** (frosted glass) and **Light Mode** (clean minimalist).
- **Live Execution Log**: Watch Monk think and act in real-time.
- **Dashboard**: View system stats, active memory, and installed skills.

## 🚀 Quick Start

### Prerequisites
- **Node.js** 18+
- **Google Gemini API Key**
- **Microsoft Edge** (required for WhatsApp & Browser automation)
- **Windows OS**

### Installation

1. **Clone the repository**
   ```bash
   cd c:/Users/iampr/OneDrive/Desktop/letskill
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```
   *If you encounter permission warnings, you can ignore them.*

3. **Configure Environment**
   Ensure your `.env` file has your API key:
   ```env
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-3-flash-preview
   PORT=5000
   ```

### Running Monk

Start the full stack (Backend + Frontend) with a single command:
```bash
npm run dev
```
- **Dashboard**: [http://localhost:5173](http://localhost:5173) (or 5174/5175 if busy)
- **Server**: Port 5000

## 🎮 Capabilities Guide

### System Control
| Command | Action |
|---------|--------|
| "Set volume to 50%" | Instantly adjusts system volume |
| "Open Notepad" | Launches application |
| "Type 'Hello World'" | Types text at current cursor |
| "Scroll down" | Scrolls the active window |

### Web Automation (Browser)
| Command | Action |
|---------|--------|
| "Search Google for AI news" | Opens browser and searches |
| "Read this page" | Extracts text from current page |
| "Click 'Sign In'" | Finds and clicks button by text |

### WhatsApp
| Command | Action |
|---------|--------|
| "Message Mom saying I'll be late" | Opens WhatsApp Web and sends msg |
| *Note: Requires you to be logged in to WhatsApp Web in Edge.* | |

### Skills Management
| Command | Action |
|---------|--------|
| "Install weather skill" | Uses `npx skills` to fetch new tools |
| "List my skills" | Shows installed capabilities |

## 🛡️ Architecture

```
Monk/
├── server.js                 # Central logic & WebSocket gateway
├── src/
│   ├── agent/                # Advanced Gemini Agent (Planner/Router)
│   ├── tools/                # Capabilities Registry (Nut.js, Puppeteer)
│   ├── memory/               # User Profile & JSON Storage
│   └── frontend/             # React + Vite Dashboard
└── package.json              # Dependencies
```

## 🛠️ Troubleshooting

- **Server fails to start (EADDRINUSE)?**
  Run `taskkill /F /IM node.exe` to clear stuck processes.
- **"Application not found"?**
  Ensure the app is in your centralized Windows PATH or Start Menu.
- **Browser automation stuck?**
  Close all Edge windows and try again (Monk needs to control the browser process).

## 📝 License
MIT License. Built for the future of AI agency.
