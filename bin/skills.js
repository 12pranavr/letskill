#!/usr/bin/env node

import { Command } from 'commander';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const program = new Command();

program
    .name('skills')
    .description('Monk Skills Manager - Download and install skills from GitHub')
    .version('1.0.0');

program
    .command('add')
    .description('Add a skill from a GitHub repository')
    .argument('<repo-url>', 'GitHub repository URL')
    .option('-s, --skill <name>', 'Specific skill name to install from the repository')
    .action(async (repoUrl, options) => {
        try {
            console.log('📦 Monk Skills Manager');
            console.log('━'.repeat(50));

            // Parse GitHub URL
            const parsed = parseGitHubUrl(repoUrl);
            if (!parsed) {
                console.error('❌ Invalid GitHub URL. Expected format: https://github.com/owner/repo');
                process.exit(1);
            }

            const { owner, repo } = parsed;
            const skillName = options.skill || repo;

            console.log(`\n📥 Installing: ${skillName}`);
            console.log(`📍 From: ${owner}/${repo}`);
            console.log('');

            // Construct skill path for the manager
            const skillPath = `${owner}/${repo}${skillName !== repo ? `/${skillName}` : ''}`;

            // Try to find and download the skill
            const skillContent = await downloadSkill(owner, repo, skillName);

            if (!skillContent) {
                console.error('\n❌ Skill not found.');
                console.error('Make sure the repository contains a SKILL.md file.');
                process.exit(1);
            }

            // Save skill to installed directory
            const projectRoot = path.resolve(__dirname, '..');
            const skillsDir = path.join(projectRoot, 'skills', 'installed');

            // Ensure directory exists
            if (!fs.existsSync(skillsDir)) {
                fs.mkdirSync(skillsDir, { recursive: true });
            }

            const skillFileName = `${owner}_${repo}_${skillName}.md`;
            const skillFilePath = path.join(skillsDir, skillFileName);

            fs.writeFileSync(skillFilePath, skillContent, 'utf-8');

            console.log('\n✅ Skill installed successfully!');
            console.log(`📄 Saved to: skills/installed/${skillFileName}`);
            console.log('\n🔄 Restart Monk to activate the skill.');

        } catch (error) {
            console.error('\n❌ Error:', error.message);
            process.exit(1);
        }
    });

program
    .command('list')
    .description('List all installed skills')
    .action(() => {
        const projectRoot = path.resolve(__dirname, '..');
        const skillsDir = path.join(projectRoot, 'skills', 'installed');

        if (!fs.existsSync(skillsDir)) {
            console.log('No skills installed yet.');
            return;
        }

        const skills = fs.readdirSync(skillsDir).filter(f => f.endsWith('.md'));

        if (skills.length === 0) {
            console.log('No skills installed yet.');
            return;
        }

        console.log('📚 Installed Skills:\n');
        skills.forEach((skill, i) => {
            const name = skill.replace('.md', '').replace(/_/g, '/');
            console.log(`  ${i + 1}. ${name}`);
        });
    });

program
    .command('remove')
    .description('Remove an installed skill')
    .argument('<skill-name>', 'Name of the skill to remove (e.g., owner_repo_skillname)')
    .action((skillName) => {
        const projectRoot = path.resolve(__dirname, '..');
        const skillsDir = path.join(projectRoot, 'skills', 'installed');
        const skillFile = path.join(skillsDir, `${skillName}.md`);

        if (!fs.existsSync(skillFile)) {
            console.error('❌ Skill not found.');
            process.exit(1);
        }

        fs.unlinkSync(skillFile);
        console.log('✅ Skill removed successfully!');
        console.log('🔄 Restart Monk to apply changes.');
    });

function parseGitHubUrl(url) {
    // Handle different GitHub URL formats
    const patterns = [
        /github\.com\/([^\/]+)\/([^\/]+)/,  // https://github.com/owner/repo
        /^([^\/]+)\/([^\/]+)$/              // owner/repo
    ];

    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) {
            return {
                owner: match[1],
                repo: match[2].replace('.git', '')
            };
        }
    }

    return null;
}

async function downloadSkill(owner, repo, skillName) {
    const urlPatterns = [
        `https://raw.githubusercontent.com/${owner}/${repo}/main/skills/${skillName}/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/master/skills/${skillName}/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/main/${skillName}/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/master/${skillName}/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`,
        `https://raw.githubusercontent.com/${owner}/${repo}/master/SKILL.md`,
    ];

    for (const url of urlPatterns) {
        try {
            console.log(`🔍 Checking: ${url.split('/').slice(-2).join('/')}`);
            const response = await axios.get(url);
            console.log(`✅ Found!`);
            return response.data;
        } catch (err) {
            continue;
        }
    }

    return null;
}

program.parse();
