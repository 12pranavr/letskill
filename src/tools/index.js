import terminalTool from './terminal.js';

const tools = {
    // Your existing tools
    terminal: terminalTool,

    // Expose terminal methods directly
    executeTerminal: terminalTool.executeTerminal.bind(terminalTool),
    executeScript: terminalTool.executeScript.bind(terminalTool),
    executeMultiple: terminalTool.executeMultiple.bind(terminalTool),
};

export default tools;
