import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default class SkillsManager {
    constructor() {
        this.skills = new Map();
        this.loadSkills();
    }

    async loadSkills() {
        const skillsDir = __dirname;

        // Get all subdirectories in skills folder
        try {
            const entries = fs.readdirSync(skillsDir, { withFileTypes: true });
            const skillFolders = entries.filter(entry => entry.isDirectory()).map(entry => entry.name);

            for (const folder of skillFolders) {
                const skillPath = path.join(skillsDir, folder, 'skill.js');
                const skillUrl = `file://${skillPath.replace(/\\/g, '/')}`; // Convert for dynamic import on Windows

                if (fs.existsSync(skillPath)) {
                    try {
                        // Dynamic import for ESM
                        const skillModule = await import(skillUrl);
                        const skill = skillModule.default;
                        this.skills.set(skill.name, skill);
                        console.log(`✓ Loaded skill: ${skill.name}`);
                    } catch (error) {
                        console.error(`✗ Failed to load skill ${folder}:`, error.message);
                    }
                }
            }
        } catch (err) {
            console.error('Error reading skills directory:', err);
        }

        console.log(`\n📦 Total skills loaded: ${this.skills.size}\n`);
    }

    getAllSkills() {
        return Array.from(this.skills.values());
    }

    getSkill(name) {
        return this.skills.get(name);
    }

    // Generate system prompt with all skills metadata
    generateSystemPrompt() {
        const skillsMetadata = this.getAllSkills().map(skill =>
            `- **${skill.name}**: ${skill.description}`
        ).join('\n');

        return `# Available Skills

You have access to the following skills:

${skillsMetadata}

When a user request matches a skill's capabilities, use the appropriate tools from that skill.
`;
    }

    // Generate detailed skill documentation for Gemini
    generateSkillsDocumentation() {
        return this.getAllSkills().map(skill => skill.toPrompt()).join('\n\n---\n\n');
    }

    // Get skills metadata for API/UI display
    getSkillsMetadata() {
        return this.getAllSkills().map(skill => skill.getMetadata());
    }
}
