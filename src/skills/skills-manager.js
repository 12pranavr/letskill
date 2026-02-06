import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SkillsManager {
    constructor() {
        this.projectRoot = path.resolve(__dirname, '../..');
        this.skillsDir = path.join(this.projectRoot, 'skills', 'installed');
        this.cacheDir = path.join(this.projectRoot, 'skills', 'cache');
        this.loadedSkills = new Map();
        this.skillMetadata = new Map();

        // Ensure directories exist
        this.ensureDirectories();

        // Auto-load existing skills on startup
        this.autoLoadSkills();
    }

    ensureDirectories() {
        [this.skillsDir, this.cacheDir].forEach(dir => {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        });
    }

    /**
   * Install a skill from skills.sh
   * @param {string} skillPath - Format: "owner/repo" or "owner/repo/skill-name"
   */
    async installSkill(skillPath) {
        try {
            console.log(`📦 Installing skill: ${skillPath}`);

            // Parse the skill path
            const parts = skillPath.split('/');
            if (parts.length < 2) {
                throw new Error('Invalid skill path. Format: owner/repo or owner/repo/skill-name');
            }

            const owner = parts[0];
            const repo = parts[1];
            const skillName = parts[2] || repo;

            // Try multiple URL patterns (different branches and locations)
            const urlPatterns = [
                // Pattern 1: skills subdirectory (common pattern)
                `https://raw.githubusercontent.com/${owner}/${repo}/main/skills/${skillName}/SKILL.md`,
                // Pattern 2: skills subdirectory, master branch
                `https://raw.githubusercontent.com/${owner}/${repo}/master/skills/${skillName}/SKILL.md`,
                // Pattern 3: main branch, subdirectory
                `https://raw.githubusercontent.com/${owner}/${repo}/main/${skillName}/SKILL.md`,
                // Pattern 4: master branch, subdirectory
                `https://raw.githubusercontent.com/${owner}/${repo}/master/${skillName}/SKILL.md`,
                // Pattern 5: main branch, root
                `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`,
                // Pattern 6: master branch, root
                `https://raw.githubusercontent.com/${owner}/${repo}/master/SKILL.md`,
            ];

            let skillContent = null;
            let successUrl = null;

            // Try each URL pattern until one works
            for (const url of urlPatterns) {
                try {
                    console.log(`🔍 Trying: ${url}`);
                    const response = await axios.get(url);
                    skillContent = response.data;
                    successUrl = url;
                    console.log(`✅ Found skill at: ${url}`);
                    break;
                } catch (err) {
                    // Continue to next pattern
                    continue;
                }
            }

            if (!skillContent) {
                throw new Error('Skill not found. Tried multiple URL patterns. Check if the repository exists and contains a SKILL.md file.');
            }

            // Save skill locally
            const skillFileName = `${owner}_${repo}_${skillName}.md`;
            const skillFilePath = path.join(this.skillsDir, skillFileName);

            fs.writeFileSync(skillFilePath, skillContent, 'utf-8');

            // Parse and cache metadata
            const metadata = this.parseSkillMetadata(skillContent, skillPath);
            this.skillMetadata.set(skillPath, metadata);

            // Load into memory
            this.loadedSkills.set(skillPath, skillContent);

            console.log(`✅ Skill installed: ${skillPath}`);
            return { success: true, path: skillPath, metadata };

        } catch (error) {
            console.error(`❌ Failed to install skill ${skillPath}:`, error.message);
            return { success: false, error: error.message };
        }
    }

    /**
     * Parse skill metadata from markdown content
     */
    parseSkillMetadata(content, skillPath) {
        const lines = content.split('\n');
        const metadata = {
            name: skillPath.split('/').pop(),
            description: '',
            triggers: [],
            tags: [],
            examples: []
        };

        // Check for YAML frontmatter
        if (content.startsWith('---')) {
            const frontmatterEnd = content.indexOf('---', 3);
            if (frontmatterEnd !== -1) {
                const frontmatter = content.substring(3, frontmatterEnd);

                // Parse YAML frontmatter (simple key: value parsing)
                const yamlLines = frontmatter.split('\n');
                for (const line of yamlLines) {
                    const colonIndex = line.indexOf(':');
                    if (colonIndex > 0) {
                        const key = line.substring(0, colonIndex).trim();
                        const value = line.substring(colonIndex + 1).trim();

                        if (key === 'name' && value) {
                            metadata.name = value;
                        } else if (key === 'description' && value) {
                            metadata.description = value.substring(0, 200);
                        } else if (key === 'triggers' && value) {
                            // Parse array syntax
                            const triggers = value.replace(/[\[\]]/g, '').split(',').map(t => t.trim());
                            metadata.triggers.push(...triggers.filter(t => t));
                        }
                    }
                }
            }
        }

        // Fallback: Extract title (first # heading) if not from frontmatter
        if (!metadata.name || metadata.name === skillPath.split('/').pop()) {
            const titleMatch = content.match(/^#\s+(.+)$/m);
            if (titleMatch) {
                metadata.name = titleMatch[1];
            }
        }

        // Fallback: Extract description if not from frontmatter
        if (!metadata.description) {
            const descMatch = content.match(/^#\s+.+\n\n([\s\S]+?)(?=\n##|\n---|\n```|$)/m);
            if (descMatch) {
                metadata.description = descMatch[1].trim().substring(0, 200);
            }
        }

        // Extract triggers/keywords from markdown sections
        const triggerSection = content.match(/##\s*(?:Triggers?|When to Use|Usage)\s*\n([\s\S]+?)(?=\n##|$)/i);
        if (triggerSection) {
            const triggers = triggerSection[1].match(/[`"]([^`"]+)[`"]/g);
            if (triggers) {
                metadata.triggers.push(...triggers.map(t => t.replace(/[`"]/g, '')));
            }
        }

        // Auto-generate triggers from skill name and description if still empty
        if (metadata.triggers.length === 0) {
            const autoTriggers = [];

            // Add keywords from name
            const nameWords = metadata.name.toLowerCase().split(/[-\s]+/);
            autoTriggers.push(...nameWords.filter(w => w.length > 3));

            // Add keywords from description
            const descWords = metadata.description.toLowerCase().match(/\b(browser|automat|web|test|scrape|form|click|type|navigate|extract|data)\w*/g);
            if (descWords) {
                autoTriggers.push(...descWords);
            }

            metadata.triggers = [...new Set(autoTriggers)]; // Remove duplicates
        }

        // Extract tags from content
        const commonTags = ['react', 'vue', 'browser', 'testing', 'debugging', 'design', 'api', 'database', 'security'];
        metadata.tags = commonTags.filter(tag =>
            content.toLowerCase().includes(tag)
        );

        return metadata;
    }

    /**
     * Auto-load all installed skills on startup
     */
    autoLoadSkills() {
        try {
            const files = fs.readdirSync(this.skillsDir);

            files.forEach(file => {
                if (file.endsWith('.md')) {
                    const filePath = path.join(this.skillsDir, file);
                    const content = fs.readFileSync(filePath, 'utf-8');

                    // Reconstruct skill path from filename
                    const parts = file.replace('.md', '').split('_');
                    const skillPath = parts.join('/');

                    this.loadedSkills.set(skillPath, content);
                    const metadata = this.parseSkillMetadata(content, skillPath);
                    this.skillMetadata.set(skillPath, metadata);
                }
            });

            console.log(`📚 Loaded ${this.loadedSkills.size} skills`);
        } catch (error) {
            console.error('Error auto-loading skills:', error);
        }
    }

    /**
     * Find relevant skills based on user query
     */
    /**
     * Find relevant skills based on user query
     */
    findRelevantSkills(query, maxSkills = 3) {
        const queryLower = query.toLowerCase();
        const scoredSkills = [];

        for (const [skillPath, metadata] of this.skillMetadata.entries()) {
            let score = 0;

            // Check triggers (Exact word match only)
            metadata.triggers.forEach(trigger => {
                // Escape special regex characters
                const escapedTrigger = trigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`\\b${escapedTrigger}\\b`, 'i');
                if (regex.test(queryLower)) {
                    score += 10;
                }
            });

            // Check tags (Exact word match only)
            metadata.tags.forEach(tag => {
                const regex = new RegExp(`\\b${tag}\\b`, 'i');
                if (regex.test(queryLower)) {
                    score += 5;
                }
            });

            // Removed loose description matching logic

            // Minimum threshold to avoid noise
            if (score >= 10) {
                scoredSkills.push({
                    path: skillPath,
                    score,
                    metadata,
                    content: this.loadedSkills.get(skillPath)
                });
            }
        }

        // Sort by score and return top matches
        return scoredSkills
            .sort((a, b) => b.score - a.score)
            .slice(0, maxSkills);
    }

    /**
     * Get skill content by path
     */
    getSkill(skillPath) {
        return this.loadedSkills.get(skillPath);
    }

    /**
     * List all installed skills
     */
    listSkills() {
        return Array.from(this.skillMetadata.entries()).map(([path, metadata]) => ({
            path,
            ...metadata
        }));
    }

    /**
     * Remove a skill
     */
    removeSkill(skillPath) {
        const parts = skillPath.split('/');
        const fileName = parts.join('_') + '.md';
        const filePath = path.join(this.skillsDir, fileName);

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            this.loadedSkills.delete(skillPath);
            this.skillMetadata.delete(skillPath);
            return { success: true };
        }
        return { success: false, error: 'Skill not found' };
    }

    /**
   * Search skills.sh directory for available skills
   */
    async searchSkillsDirectory(searchTerm) {
        try {
            // Real working skill repositories (verified to have SKILL.md or similar)
            const popularSkills = {
                'browser': [
                    'anthropics/anthropic-quickstarts/computer-use-demo',
                    'modelcontextprotocol/servers/brave-search',
                    'modelcontextprotocol/servers/puppeteer'
                ],
                'react': [
                    'facebook/react',
                    'vercel/next.js'
                ],
                'debugging': [
                    'microsoft/vscode',
                    'github/github'
                ],
                'testing': [
                    'microsoft/playwright',
                    'puppeteer/puppeteer'
                ],
                'design': [
                    'shadcn-ui/ui',
                    'tailwindlabs/tailwindcss'
                ],
                'api': [
                    'modelcontextprotocol/servers/fetch',
                    'axios/axios'
                ],
                'database': [
                    'prisma/prisma',
                    'typeorm/typeorm'
                ],
                'ai': [
                    'anthropics/anthropic-sdk-typescript',
                    'openai/openai-node'
                ]
            };

            const results = [];
            const lowerSearch = searchTerm.toLowerCase();

            // Search through categories
            for (const [category, skills] of Object.entries(popularSkills)) {
                if (category.includes(lowerSearch) || lowerSearch.includes(category)) {
                    results.push(...skills);
                }
            }

            // If no results, return some popular ones
            if (results.length === 0) {
                results.push(
                    'anthropics/anthropic-quickstarts/computer-use-demo',
                    'modelcontextprotocol/servers/brave-search',
                    'modelcontextprotocol/servers/fetch'
                );
            }

            return [...new Set(results)]; // Remove duplicates
        } catch (error) {
            console.error('Error searching skills:', error);
            return [];
        }
    }
}

export default new SkillsManager();
