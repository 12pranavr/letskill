import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

export class MCPManager {
    constructor(toolRegistry) {
        this.toolRegistry = toolRegistry;
        this.servers = new Map();
        this.registerManagementTools();
    }

    registerManagementTools() {
        this.toolRegistry.register({
            name: 'connect_mcp_server',
            description: 'Connect to an MCP server (e.g., filesystem, git, notion) to add its capabilities to the agent.',
            parameters: {
                type: 'object',
                properties: {
                    name: { type: 'string', description: 'Unique name for this server connection' },
                    command: { type: 'string', description: 'Command to execute (e.g. npx)' },
                    args: { type: 'array', items: { type: 'string' }, description: 'Arguments for the command' }
                },
                required: ['name', 'command', 'args']
            },
            handler: async (args) => {
                await this.addServer(args.name, {
                    command: args.command,
                    args: args.args
                });
                return { success: true, message: `Connected to MCP server: ${args.name}` };
            }
        });
    }

    async addServer(name, config) {
        try {
            console.log(`[MCPManager] Connecting to server: ${name}...`);

            const transport = new StdioClientTransport({
                command: config.command,
                args: config.args,
                env: process.env // Inherit env
            });

            const client = new Client({
                name: `monk-${name}`,
                version: '1.0.0'
            }, {
                capabilities: {}
            });

            await client.connect(transport);

            const result = await client.listTools();
            const tools = result.tools;

            console.log(`[MCPManager] Connected to ${name}. Found ${tools.length} tools.`);

            const mcpTools = tools.map(t => ({
                // Use original name. If collision, we might need namespacing later.
                name: t.name,
                description: `[MCP: ${name}] ${t.description || ''}`,
                parameters: t.inputSchema, // Direct schema mapping
                handler: async (args) => {
                    const executionResult = await client.callTool({
                        name: t.name,
                        arguments: args
                    });

                    // Simplify MCP result
                    if (executionResult.content && Array.isArray(executionResult.content)) {
                        const textContent = executionResult.content
                            .filter(c => c.type === 'text')
                            .map(c => c.text)
                            .join('\n');
                        return { output: textContent };
                    }
                    return executionResult;
                }
            }));

            this.toolRegistry.registerGroup(mcpTools);
            this.servers.set(name, client);

        } catch (error) {
            console.error(`[MCPManager] Failed to connect to ${name}:`, error.message);
        }
    }
}
