import * as applications from './applications.js';
import * as fileSystem from './file-system.js';
import * as browser from './browser.js';
import * as systemInfo from './system-info.js';

// Tool registry with metadata
export const TOOLS = {
    // Application tools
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

    // File system tools
    readFile: {
        fn: fileSystem.readFile,
        description: 'Read contents of a file',
        permissionLevel: 0,
        params: ['path']
    },
    writeFile: {
        fn: fileSystem.writeFile,
        description: 'Create or overwrite a file',
        permissionLevel: 1,
        params: ['path', 'content']
    },
    deleteFile: {
        fn: fileSystem.deleteFile,
        description: 'Delete a file',
        permissionLevel: 2,
        params: ['path']
    },
    listDirectory: {
        fn: fileSystem.listDirectory,
        description: 'List contents of a directory',
        permissionLevel: 0,
        params: ['path']
    },
    searchFiles: {
        fn: fileSystem.searchFiles,
        description: 'Search for files by pattern',
        permissionLevel: 0,
        params: ['pattern', 'directory']
    },
    organizeFiles: {
        fn: fileSystem.organizeFiles,
        description: 'Auto-organize files by type',
        permissionLevel: 1,
        params: ['source_dir', 'rules']
    },

    // Browser tools
    openBrowser: {
        fn: browser.openBrowser,
        description: 'Open a URL in browser',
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

    // System info tools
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
    }
};

export function getTool(name) {
    return TOOLS[name];
}

export function getAllTools() {
    return Object.entries(TOOLS).map(([name, tool]) => ({
        name,
        description: tool.description,
        permissionLevel: tool.permissionLevel,
        params: tool.params
    }));
}
