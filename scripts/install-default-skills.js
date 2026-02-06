import skillsManager from '../src/skills/skills-manager.js';

const defaultSkills = [
    'browser-use/browser-use',
    'obra/superpowers/systematic-debugging',
    'anthropics/skills/webapp-testing',
    'sickn33/antigravity-awesome-skills/browser-automation',
    'sickn33/antigravity-awesome-skills/systematic-debugging'
];

async function installDefaults() {
    console.log('📦 Installing default skills...\n');

    for (const skill of defaultSkills) {
        console.log(`Installing: ${skill}`);
        await skillsManager.installSkill(skill);
        console.log('');
    }

    console.log('✅ All default skills installed!');
}

installDefaults();
