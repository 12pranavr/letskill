import { getTool } from './registry.js';
import { checkPermission } from '../security/permission-manager.js';

export async function executeTool(toolName, params, sessionId) {
    try {
        // Get tool from registry
        const tool = getTool(toolName);

        if (!tool) {
            return {
                success: false,
                message: `Tool "${toolName}" not found.`,
                error: 'TOOL_NOT_FOUND'
            };
        }

        // Check permissions
        const permissionResult = await checkPermission(
            toolName,
            tool.permissionLevel,
            params,
            sessionId
        );

        if (!permissionResult.allowed) {
            return {
                success: false,
                message: permissionResult.message,
                error: 'PERMISSION_DENIED',
                requiresApproval: permissionResult.requiresApproval,
                permissionData: permissionResult.data
            };
        }

        // Execute the tool
        const result = await tool.fn(params);

        return {
            ...result,
            toolName,
            timestamp: new Date().toISOString()
        };

    } catch (error) {
        console.error(`Tool execution error (${toolName}):`, error);

        return {
            success: false,
            message: `Error executing ${toolName}: ${error.message}`,
            error: error.message,
            toolName
        };
    }
}

export async function executeToolChain(tools, sessionId) {
    const results = [];

    for (const { name, params } of tools) {
        const result = await executeTool(name, params, sessionId);
        results.push(result);

        // If permission denied and requires approval, stop execution
        if (!result.success && result.requiresApproval) {
            break;
        }

        // If tool failed, continue but log the error
        if (!result.success) {
            console.warn(`Tool ${name} failed:`, result.message);
        }
    }

    return results;
}
