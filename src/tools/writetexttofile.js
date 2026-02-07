import fs from 'fs';
import path from 'path';

export async function execute(params) {
    const { filePath, content, append = true } = params;
    try {
        // Ensure directory exists
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        if (append) {
            fs.appendFileSync(filePath, content + '\n');
        } else {
            fs.writeFileSync(filePath, content);
        }
        return { success: true, message: `Successfully wrote to ${filePath}` };
    } catch (error) {
        return { success: false, message: error.message };
    }
}