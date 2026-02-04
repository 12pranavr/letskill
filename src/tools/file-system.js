import fs from 'fs/promises';
import path from 'path';
import os from 'os';

// Resolve paths like ~/Documents to actual paths
function resolvePath(filePath) {
    if (filePath.startsWith('~/')) {
        return path.join(os.homedir(), filePath.slice(2));
    }
    return path.resolve(filePath);
}

export async function readFile({ path: filePath }) {
    try {
        const resolvedPath = resolvePath(filePath);
        const content = await fs.readFile(resolvedPath, 'utf-8');

        return {
            success: true,
            message: `File read successfully.`,
            data: content,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to read file: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function writeFile({ path: filePath, content }) {
    try {
        const resolvedPath = resolvePath(filePath);
        const dir = path.dirname(resolvedPath);

        // Create directory if it doesn't exist
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(resolvedPath, content, 'utf-8');

        return {
            success: true,
            message: `File created/updated at ${resolvedPath}`,
            permissionLevel: 1
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to write file: ${error.message}`,
            permissionLevel: 1
        };
    }
}

export async function deleteFile({ path: filePath }) {
    try {
        const resolvedPath = resolvePath(filePath);
        await fs.unlink(resolvedPath);

        return {
            success: true,
            message: `File deleted: ${resolvedPath}`,
            permissionLevel: 2
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to delete file: ${error.message}`,
            permissionLevel: 2
        };
    }
}

export async function listDirectory({ path: dirPath }) {
    try {
        const resolvedPath = resolvePath(dirPath);
        const entries = await fs.readdir(resolvedPath, { withFileTypes: true });

        const formatted = entries.map(entry =>
            `${entry.isDirectory() ? '📁' : '📄'} ${entry.name}`
        ).join('\n');

        return {
            success: true,
            message: `Contents of ${resolvedPath}:\n${formatted}`,
            data: entries.map(e => ({ name: e.name, isDirectory: e.isDirectory() })),
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to list directory: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function searchFiles({ pattern, directory }) {
    try {
        const resolvedPath = resolvePath(directory || '~/');
        const entries = await fs.readdir(resolvedPath, { withFileTypes: true });

        const matches = entries
            .filter(entry => entry.name.toLowerCase().includes(pattern.toLowerCase()))
            .map(entry => path.join(resolvedPath, entry.name));

        return {
            success: true,
            message: `Found ${matches.length} matches:\n${matches.join('\n')}`,
            data: matches,
            permissionLevel: 0
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to search files: ${error.message}`,
            permissionLevel: 0
        };
    }
}

export async function organizeFiles({ source_dir, rules }) {
    try {
        const resolvedPath = resolvePath(source_dir);
        const entries = await fs.readdir(resolvedPath, { withFileTypes: true });

        let movedCount = 0;

        for (const entry of entries) {
            if (entry.isFile()) {
                const ext = path.extname(entry.name).toLowerCase();
                let targetFolder = null;

                // Default organization rules
                if (['.jpg', '.png', '.gif', '.jpeg', '.webp'].includes(ext)) {
                    targetFolder = 'Images';
                } else if (['.pdf', '.doc', '.docx', '.txt'].includes(ext)) {
                    targetFolder = 'Documents';
                } else if (['.zip', '.rar', '.7z'].includes(ext)) {
                    targetFolder = 'Archives';
                } else if (['.exe', '.msi'].includes(ext)) {
                    targetFolder = 'Installers';
                }

                if (targetFolder) {
                    const targetPath = path.join(resolvedPath, targetFolder);
                    await fs.mkdir(targetPath, { recursive: true });

                    const sourcePath = path.join(resolvedPath, entry.name);
                    const destPath = path.join(targetPath, entry.name);

                    await fs.rename(sourcePath, destPath);
                    movedCount++;
                }
            }
        }

        return {
            success: true,
            message: `Organized ${movedCount} files in ${resolvedPath}`,
            permissionLevel: 1
        };
    } catch (error) {
        return {
            success: false,
            message: `Failed to organize files: ${error.message}`,
            permissionLevel: 1
        };
    }
}
