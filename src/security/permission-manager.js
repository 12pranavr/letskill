// Permission levels:
// 0 - No permission needed (read operations)
// 1 - Ask once (send, download, create/modify)
// 2 - Ask with details (delete, kill, system commands)
// 3 - Refuse (format, system files, security)

const PERMISSION_CACHE = new Map();

export function getPermissionLevel(level) {
    const levels = {
        0: { name: 'Safe', color: '#4CAF50', requiresApproval: false },
        1: { name: 'Low Risk', color: '#FF9800', requiresApproval: true },
        2: { name: 'High Risk', color: '#F44336', requiresApproval: true },
        3: { name: 'Blocked', color: '#9E9E9E', requiresApproval: false }
    };

    return levels[level] || levels[0];
}

export async function checkPermission(toolName, permissionLevel, params, sessionId) {
    const levelData = getPermissionLevel(permissionLevel);

    // Level 0 - Auto-approve
    if (permissionLevel === 0) {
        return {
            allowed: true,
            message: 'Permission granted (safe operation)'
        };
    }

    // Level 3 - Auto-deny
    if (permissionLevel === 3) {
        return {
            allowed: false,
            message: 'This operation is blocked for security reasons.',
            requiresApproval: false
        };
    }

    // Check cache for previous approval
    const cacheKey = `${sessionId}-${toolName}-${JSON.stringify(params)}`;
    if (PERMISSION_CACHE.has(cacheKey)) {
        const cached = PERMISSION_CACHE.get(cacheKey);
        return {
            allowed: cached.allowed,
            message: cached.allowed ? 'Permission granted (previously approved)' : 'Permission denied'
        };
    }

    // Level 1 or 2 - Requires user approval
    return {
        allowed: false,
        requiresApproval: true,
        message: 'This operation requires user approval.',
        data: {
            toolName,
            permissionLevel,
            levelName: levelData.name,
            color: levelData.color,
            params,
            reversible: permissionLevel === 1,
            sessionId,
            cacheKey
        }
    };
}

export function recordPermissionDecision(cacheKey, allowed) {
    PERMISSION_CACHE.set(cacheKey, { allowed, timestamp: Date.now() });
}

export function clearPermissionCache() {
    PERMISSION_CACHE.clear();
}
