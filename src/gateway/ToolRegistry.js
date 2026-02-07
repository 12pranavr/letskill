import { TOOLS } from '../tools/registry.js';
import { WindowsTools } from '../tools/WindowsTools.js';

export class ToolRegistry {
    constructor() {
        this.tools = new Map();
        this.loadStaticTools();
        this.loadWindowsTools();
    }

    register(tool) {
        this.tools.set(tool.name, tool);
        // console.log(`[ToolRegistry] Registered: ${tool.name}`);
    }

    registerGroup(tools) {
        tools.forEach(t => this.register(t));
    }

    loadStaticTools() {
        // Load legacy static tools from src/tools/registry.js
        for (const [name, def] of Object.entries(TOOLS)) {
            this.register({
                name: name,
                description: def.description,
                parameters: {
                    type: 'object',
                    properties: this.convertParamsToSchema(def.params),
                    required: def.params // Assume all listed params are required for simplicity in legacy migration
                },
                handler: async (args) => {
                    // Map args object back to positional or named expects of legacy functions
                    // Most legacy functions take a single object param from registry.js wrapper
                    // But let's check registry.js again. 
                    // Yes, registry.js wrappers like getRecentDownloads take "params" object.
                    // So we can pass args directly.
                    return await def.fn(args);
                }
            });
        }
    }

    loadWindowsTools() {
        this.registerGroup(WindowsTools.getToolDeclarations());
    }

    convertParamsToSchema(paramNames) {
        const properties = {};
        if (Array.isArray(paramNames)) {
            paramNames.forEach(p => {
                properties[p] = { type: 'string' }; // Default to string for legacy tools
            });
        }
        return properties;
    }

    async executeTool(name, args) {
        // Check WindowsTools first if checking specific native tools that might overlap
        // But we registered them into the map, so map lookup is fine.

        const tool = this.tools.get(name);
        if (!tool) {
            // Check if it is a class static method (WindowsTools) handle natively?
            // No, we registered them.
            throw new Error(`Tool not found: ${name}`);
        }

        try {
            if (tool.handler) {
                return await tool.handler(args);
            } else if (tool.fn) {
                // Fallback for legacy if not fully converted
                return await tool.fn(args);
            }
        } catch (error) {
            console.error(`[ToolRegistry] Error executing ${name}:`, error);
            return { error: error.message };
        }
    }

    listTools() {
        return Array.from(this.tools.values()).map(t => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters
        }));
    }
}
