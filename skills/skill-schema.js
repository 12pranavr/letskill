/**
 * Skill Schema for Monk
 * Defines the structure of a skill
 */

export default class Skill {
    constructor(name, description, capabilities, examples, tools) {
        this.name = name;
        this.description = description;
        this.capabilities = capabilities;
        this.examples = examples;
        this.tools = tools;
        this.metadata = {
            version: '1.0.0',
            author: 'Monk',
            created: new Date().toISOString()
        };
    }

    // Convert skill to prompt format for Gemini
    toPrompt() {
        return `
# ${this.name} Skill

## Description
${this.description}

## Capabilities
${this.capabilities.map(c => `- ${c}`).join('\n')}

## Examples
${this.examples.map(ex => `
### ${ex.title}
**User Request:** ${ex.userRequest}
**Action:** ${ex.action}
**Code:**
\`\`\`${ex.language || 'javascript'}
${ex.code}
\`\`\`
`).join('\n')}

## Available Tools
${this.tools.map(t => `- ${t.name}: ${t.description}`).join('\n')}
`;
    }

    // Get skill metadata for discovery
    getMetadata() {
        return {
            name: this.name,
            description: this.description,
            capabilities: this.capabilities,
            tools: this.tools.map(t => t.name)
        };
    }
}
