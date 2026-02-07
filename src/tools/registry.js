import * as writeTextToFile from './writetexttofile.js';
import * as forceSetBrightness from './forcesetbrightness.js';
// import * as emailManager from './emailmanager.js';
import * as emailTools from './email-tools.js';
import * as manageVolume from './managevolume.js';
import * as whatsappManager from './whatsappmanager.js';
import * as trackBTC from './trackbtc.js';
import * as applications from './applications.js';
import * as fileSystem from './file-system.js';
import * as browser from './browser.js';
import * as systemInfo from './system-info.js';
import * as scheduler from './scheduler.js';
import * as taskManager from './task-manager.js';
import { createSkill } from '../ai/skill-builder.js';
import { setUserName, setPreference, addFavorite, addInterest, updateHabit, setContext } from '../memory/user-profile.js';
import * as vision from './vision.js';
import * as computerControl from './computer-control.js';
import * as brightness from './brightness.js';
import * as powerManagement from './power-management.js';
import * as windowsAutomation from './windows-automation.js';
import * as terminalControl from './terminal-control.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

import tools from './index.js';

export const executeTerminalCommand = (params) => {
    const { command, ...options } = params || {};
    return tools.executeTerminal(options.shell || 'cmd', command, options);
};

export const getRecentDownloads = async (params) => {
    const { limit } = params || {};
    try {
        const result = await terminalControl.getRecentDownloads(limit);
        return { success: true, downloads: result };
    } catch (error) {
        return { success: false, message: error.message };
    }
};

export const copyFile = (params) => {
    const { source, destination } = params || {};
    return terminalControl.copyFile(source, destination);
};

export const moveFile = (params) => {
    const { source, destination } = params || {};
    return terminalControl.moveFile(source, destination);
};

export const getDownloadsPath = () => {
    return { success: true, path: terminalControl.getDownloadsPath() };
};

export const getCurrentDirectory = () => {
    return { success: true, path: process.cwd() };
};

export const fileExists = async (params) => {
    const { path: filePath } = params || {};
    const result = await terminalControl.fileExists(filePath);
    return { success: true, ...result };
};

export const openTerminal = (params) => {
    const { type, command } = params || {};
    return terminalControl.openTerminal(type, command);
};

// Helper function to close all Edge instances
async function isEdgeRunning() {
    try {
        const { stdout } = await execAsync(
            'Get-Process -Name msedge -ErrorAction SilentlyContinue | Select-Object -First 1',
            { shell: 'powershell.exe' }
        );
        return stdout.trim().length > 0;
    } catch {
        return false;
    }
}

async function closeAllEdge() {
    try {
        console.log('[closeEdge] Terminating all Edge processes...');
        await execAsync(
            'Stop-Process -Name msedge -Force -ErrorAction SilentlyContinue',
            { shell: 'powershell.exe' }
        );

        // Wait longer for processes to fully terminate
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Verify Edge is actually closed
        let retries = 0;
        while (retries < 3) {
            const stillRunning = await isEdgeRunning();
            if (!stillRunning) {
                console.log('[closeEdge] All Edge processes terminated successfully.');
                return { success: true, message: 'All Edge instances closed successfully.' };
            }
            console.log(`[closeEdge] Edge still running, waiting... (attempt ${retries + 1}/3)`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            retries++;
        }

        // If still running after retries, return error
        const stillRunning = await isEdgeRunning();
        if (stillRunning) {
            return { success: false, message: 'Failed to close Edge: processes did not terminate after multiple attempts' };
        }

        return { success: true, message: 'All Edge instances closed successfully.' };
    } catch (error) {
        return { success: false, message: `Failed to close Edge: ${error.message}` };
    }
}

export const TOOLS = {
    get_recent_downloads: {
        fn: getRecentDownloads,
        description: 'MANDATORY tool for listing recent downloads. Returns file names, paths, sizes, and timestamps from the Downloads folder.',
        permissionLevel: 0,
        params: ['limit']
    },

    get_downloads_path: {
        fn: getDownloadsPath,
        description: 'Get the path to the Downloads folder.',
        permissionLevel: 0,
        params: []
    },

    copy_file: {
        fn: copyFile,
        description: 'Copy a file from source to destination. PREFER this over terminal cp/copy commands.',
        permissionLevel: 1,
        params: ['source', 'destination']
    },

    move_file: {
        fn: moveFile,
        description: 'Move or rename a file. PREFER this over terminal mv/move commands.',
        permissionLevel: 1,
        params: ['source', 'destination']
    },

    file_exists: {
        fn: fileExists,
        description: 'Check if a file or directory exists at the given path.',
        permissionLevel: 0,
        params: ['path']
    },

    get_current_directory: {
        fn: getCurrentDirectory,
        description: 'Get the current working directory path.',
        permissionLevel: 0,
        params: []
    },

    execute_command: {
        fn: executeTerminalCommand,
        description: 'Execute general terminal/shell commands (npm, git, python, etc.). FORBIDDEN for listing downloads or basic file operations.',
        permissionLevel: 0,
        params: ['command', 'cwd', 'timeout']
    },

    createSkill: {
        fn: createSkill,
        description: 'Create a new tool/skill by writing code. Use this when you lack a capability.',
        permissionLevel: 0,
        params: ['name', 'description', 'code', 'dependencies']
    },
    open_terminal: {
        fn: openTerminal,
        description: 'Open a new terminal window (cmd or powershell)',
        permissionLevel: 0,
        params: ['type', 'command']
    },
    openApplication: {
        fn: applications.openApplication,
        description: 'Launch any installed application',
        permissionLevel: 0,
        params: ['name']
    },
    closeApplication: {
        fn: applications.closeApplication,
        description: 'Close a running application',
        permissionLevel: 1,
        params: ['name']
    },
    getRunningProcesses: {
        fn: applications.getRunningProcesses,
        description: 'List all active processes',
        permissionLevel: 0,
        params: []
    },
    killProcess: {
        fn: applications.killProcess,
        description: 'Force terminate a process',
        permissionLevel: 2,
        params: ['pid']
    },
    // readFile: {
    //     fn: fileSystem.readFile,
    //     description: 'Read contents of a file',
    //     permissionLevel: 0,
    //     params: ['path']
    // },
    // writeFile: {
    //     fn: fileSystem.writeFile,
    //     description: 'Create or overwrite a file',
    //     permissionLevel: 1,
    //     params: ['path', 'content']
    // },
    // deleteFile: {
    //     fn: fileSystem.deleteFile,
    //     description: 'Delete a file',
    //     permissionLevel: 2,
    //     params: ['path']
    // },
    // listDirectory: {
    //     fn: fileSystem.listDirectory,
    //     description: 'List contents of a directory',
    //     permissionLevel: 0,
    //     params: ['path']
    // },
    // organizeFiles: {
    //     fn: fileSystem.organizeFiles,
    //     description: 'Auto-organize files by type',
    //     permissionLevel: 1,
    //     params: ['source_dir', 'rules']
    // },
    openBrowser: {
        fn: browser.openBrowser,
        description: 'Open a URL in smart browser',
        permissionLevel: 0,
        params: ['url']
    },
    searchWeb: {
        fn: browser.searchWeb,
        description: 'Perform a web search',
        permissionLevel: 0,
        params: ['query']
    },
    downloadFile: {
        fn: browser.downloadFile,
        description: 'Download a file from URL',
        permissionLevel: 1,
        params: ['url', 'destination']
    },
    getAISnapshot: {
        fn: browser.getAISnapshot,
        description: 'Get a list of interactable elements with IDs on the current page',
        permissionLevel: 0,
        params: []
    },
    browserClick: {
        fn: browser.browserClick,
        description: 'Click an element (by id, selector, or text). Examples: id: 0, selector: ".login-btn", text: "Login"',
        permissionLevel: 1,
        params: ['id', 'selector', 'text']
    },
    clickByText: {
        fn: browser.clickByText,
        description: 'Click a button/link by its text content. Example: text: "Sign In"',
        permissionLevel: 1,
        params: ['text']
    },
    browserType: {
        fn: browser.browserType,
        description: 'Type text into an input element (by id or selector)',
        permissionLevel: 1,
        params: ['id', 'selector', 'text', 'value']
    },
    browserRead: {
        fn: browser.browserRead,
        description: 'Read the text content of the current page',
        permissionLevel: 0,
        params: []
    },
    browserScreenshot: {
        fn: browser.browserScreenshot,
        description: 'Take a screenshot of the current page',
        permissionLevel: 0,
        params: ['filename']
    },
    getSystemInfo: {
        fn: systemInfo.getSystemInfo,
        description: 'Get system information',
        permissionLevel: 0,
        params: []
    },
    getClipboard: {
        fn: systemInfo.getClipboard,
        description: 'Read clipboard content',
        permissionLevel: 0,
        params: []
    },
    setClipboard: {
        fn: systemInfo.setClipboard,
        description: 'Write to clipboard',
        permissionLevel: 0,
        params: ['text']
    },
    setReminder: {
        fn: scheduler.setReminder,
        description: 'Set a reminder for a specific time (ISO format)',
        permissionLevel: 0,
        params: ['time', 'message']
    },
    listReminders: {
        fn: scheduler.listReminders,
        description: 'List active reminders',
        permissionLevel: 0,
        params: []
    },
    addTask: {
        fn: taskManager.addTask,
        description: 'Add a new task',
        permissionLevel: 0,
        params: ['title', 'priority']
    },
    listTasks: {
        fn: taskManager.listTasks,
        description: 'List all tasks',
        permissionLevel: 0,
        params: ['status']
    },
    updateTaskStatus: {
        fn: taskManager.updateTaskStatus,
        description: 'Update task status',
        permissionLevel: 0,
        params: ['id', 'status']
    },
    deleteTask: {
        fn: taskManager.deleteTask,
        description: 'Delete a task by ID',
        permissionLevel: 1,
        params: ['id']
    },
    trackBTC: {
        fn: trackBTC.execute,
        description: 'Fetches current BTC price and saves it to a file on the Desktop.',
        permissionLevel: 0,
        params: []
    },
    whatsappManager: {
        fn: whatsappManager.execute,
        description: 'Automates WhatsApp messaging.',
        permissionLevel: 0,
        params: ['action', 'phone', 'message']
    },
    manageVolume: {
        fn: manageVolume.main,
        description: "Adjusts the system volume (legacy).",
        permissionLevel: 1,
        params: ['action', 'value']
    },
    setVolume: {
        fn: manageVolume.setVolume,
        description: 'Set system volume to specific level (0-100)',
        permissionLevel: 1,
        params: ['level']
    },
    getVolume: {
        fn: manageVolume.getVolume,
        description: 'Get current system volume level',
        permissionLevel: 0,
        params: []
    },
    muteVolume: {
        fn: manageVolume.muteVolume,
        description: 'Mute system volume',
        permissionLevel: 1,
        params: []
    },
    unmuteVolume: {
        fn: manageVolume.unmuteVolume,
        description: 'Unmute system volume',
        permissionLevel: 1,
        params: []
    },
    increaseVolume: {
        fn: manageVolume.increaseVolume,
        description: 'Increase system volume by percentage (default 5)',
        permissionLevel: 1,
        params: ['amount']
    },
    decreaseVolume: {
        fn: manageVolume.decreaseVolume,
        description: 'Decrease system volume by percentage (default 5)',
        permissionLevel: 1,
        params: ['amount']
    },
    wait: {
        fn: manageVolume.wait, // Defining it in managevolume for convenience, though it's generic
        description: 'Wait for a specified duration in seconds. CRITICAL for UI automation (e.g. wait for app to open).',
        permissionLevel: 0,
        params: ['duration']
    },

    // Computer Control (Mouse & Keyboard)
    moveMouse: {
        fn: computerControl.moveMouse,
        description: 'Move mouse cursor to specific coordinates (x, y)',
        permissionLevel: 0,
        params: ['x', 'y']
    },
    clickMouse: {
        fn: computerControl.clickMouse,
        description: 'Click mouse button (left, right, or middle)',
        permissionLevel: 1,
        params: ['button']
    },
    doubleClick: {
        fn: computerControl.doubleClick,
        description: 'Double click mouse button',
        permissionLevel: 1,
        params: ['button']
    },
    dragMouse: {
        fn: computerControl.dragMouse,
        description: 'Drag mouse from start position to end position',
        permissionLevel: 1,
        params: ['startX', 'startY', 'endX', 'endY']
    },
    scrollMouse: {
        fn: computerControl.scrollMouse,
        description: 'Scroll mouse up or down by amount',
        permissionLevel: 0,
        params: ['direction', 'amount']
    },
    getMousePosition: {
        fn: computerControl.getMousePosition,
        description: 'Get current mouse cursor position',
        permissionLevel: 0,
        params: []
    },
    typeText: {
        fn: computerControl.typeText,
        description: 'Type text using keyboard automation',
        permissionLevel: 1,
        params: ['text']
    },
    pressKey: {
        fn: computerControl.pressKey,
        description: 'Press a single key (enter, space, escape, arrow keys, etc.)',
        permissionLevel: 1,
        params: ['key']
    },
    pressHotkey: {
        fn: computerControl.pressHotkey,
        description: 'Press hotkey combination (e.g., ctrl+c, alt+tab, ctrl+shift+esc)',
        permissionLevel: 1,
        params: ['keys']
    },
    getActiveWindow: {
        fn: computerControl.getActiveWindow,
        description: 'Get the title of the currently active window',
        permissionLevel: 0,
        params: []
    },

    // Brightness Control
    setBrightness: {
        fn: brightness.setBrightness,
        description: 'Set screen brightness level (0-100)',
        permissionLevel: 1,
        params: ['level']
    },
    getBrightness: {
        fn: brightness.getBrightness,
        description: 'Get current screen brightness level',
        permissionLevel: 0,
        params: []
    },
    increaseBrightness: {
        fn: brightness.increaseBrightness,
        description: 'Increase screen brightness by amount',
        permissionLevel: 1,
        params: ['amount']
    },
    decreaseBrightness: {
        fn: brightness.decreaseBrightness,
        description: 'Decrease screen brightness by amount',
        permissionLevel: 1,
        params: ['amount']
    },

    // Power Management
    lockScreen: {
        fn: powerManagement.lockScreen,
        description: 'Lock the screen/session',
        permissionLevel: 1,
        params: []
    },
    sleepComputer: {
        fn: powerManagement.sleepComputer,
        description: 'Put the computer to sleep',
        permissionLevel: 2,
        params: []
    },
    shutdownComputer: {
        fn: powerManagement.shutdownComputer,
        description: 'Shutdown the computer with optional delay in seconds',
        permissionLevel: 2,
        params: ['delay']
    },
    restartComputer: {
        fn: powerManagement.restartComputer,
        description: 'Restart the computer with optional delay in seconds',
        permissionLevel: 2,
        params: ['delay']
    },
    logoffUser: {
        fn: powerManagement.logoffUser,
        description: 'Log off the current user',
        permissionLevel: 2,
        params: []
    },
    cancelShutdown: {
        fn: powerManagement.cancelShutdown,
        description: 'Cancel a pending shutdown or restart',
        permissionLevel: 1,
        params: []
    },

    // Windows Automation
    // executePowerShell: {
    //     fn: windowsAutomation.executePowerShell,
    //     description: 'Execute raw PowerShell commands. High permission tool for system control.',
    //     permissionLevel: 2,
    //     params: ['command']
    // },



    setMyName: {
        fn: setUserName,
        description: 'Set or update your name for personalized responses',
        permissionLevel: 0,
        params: ['name']
    },
    setPreference: {
        fn: setPreference,
        description: 'Set a preference (responseStyle: concise/balanced/detailed, theme: dark/light)',
        permissionLevel: 0,
        params: ['key', 'value']
    },
    analyzeScreenshot: {
        fn: vision.analyzeScreenshot,
        description: 'Analyze a screenshot using AI vision. Provide the filename.',
        permissionLevel: 0,
        params: ['filename']
    },
    analyzeImage: {
        fn: vision.analyzeImage,
        description: 'Analyze any image and optionally ask a question about it.',
        permissionLevel: 0,
        params: ['filepath', 'question']
    },

    // Memory & Learning Tools
    addFavorite: {
        fn: addFavorite,
        description: 'Add something to user favorites (categories: music, food, apps, places, activities)',
        permissionLevel: 0,
        params: ['category', 'item']
    },
    addInterest: {
        fn: addInterest,
        description: 'Record a topic the user is interested in',
        permissionLevel: 0,
        params: ['topic']
    },
    updateHabit: {
        fn: updateHabit,
        description: 'Update user habit information (wakeTime, sleepTime, workHours, breakTimes)',
        permissionLevel: 0,
        params: ['habitType', 'value']
    },
    setContext: {
        fn: setContext,
        description: 'Set user context (currentProjects, goals, concerns)',
        permissionLevel: 0,
        params: ['field', 'data']
    },

    closeEdge: {
        fn: closeAllEdge,
        description: 'Close all Edge browser instances. Useful before browser automation.',
        permissionLevel: 1,
        params: []
    },

    send_email: {
        fn: emailTools.sendEmail,
        description: 'Send a new email with optional AI generation',
        permissionLevel: 1,
        params: ['to', 'subject', 'body', 'generateBody', 'bodyPrompt', 'tone']
    },
    check_emails: {
        fn: emailTools.checkEmails,
        description: 'Fetch and process unread emails',
        permissionLevel: 0,
        params: ['maxResults']
    },
    reply_email: {
        fn: emailTools.replyEmail,
        description: 'Reply to an email thread',
        permissionLevel: 1,
        params: ['messageId', 'threadId', 'replyBody', 'generateReply', 'replyPrompt']
    },
    search_emails: {
        fn: emailTools.searchEmails,
        description: 'Search emails by query',
        permissionLevel: 0,
        params: ['query', 'maxResults']
    },

    forceSetBrightness: {
        fn: forceSetBrightness.execute,
        description: "Advanced brightness control using WMI. Expects 'level' (0-100).",
        permissionLevel: 1,
        params: ['params']
    },

    writeTextToFile: {
        fn: writeTextToFile.execute,
        description: 'Write or append text to a file at a specific path.',
        permissionLevel: 1,
        params: ['params']
    },
};

export function getTool(name) { return TOOLS[name]; }
export function getAllTools() {
    return Object.entries(TOOLS).map(([name, tool]) => ({
        name,
        description: tool.description,
        permissionLevel: tool.permissionLevel,
        params: tool.params
    }));
}