import { getSystemPrompt } from '../src/ai/prompt-templates.js';

async function main() {
    try {
        console.log('--- SYSTEM PROMPT START ---');
        const prompt = await getSystemPrompt();
        console.log(prompt);
        console.log('--- SYSTEM PROMPT END ---');

        if (prompt.includes('executePowerShell')) {
            console.log('\n❌ FAIL: executePowerShell found in prompt!');
            if (prompt.includes('AVAILABLE TOOLS\n' + '... executePowerShell')) {
                console.log('It is in the TOOLS list.');
            } else {
                console.log('It is in the HISTORY or TEXT, but not necessarily TOOLS list.');
            }
        } else {
            console.log('\n✅ PASS: executePowerShell NOT found in prompt.');
        }

    } catch (error) {
        console.error(error);
    }
}

main();
