import axios from 'axios';

async function verify() {
    try {
        console.log('Testing User Query: "Force scan: show me all files starting with jarvis on desktop"');
        const response = await axios.post('http://localhost:5000/api/command', {
            command: 'Force scan: show me all files starting with jarvis on desktop'
        });

        console.log('\nResponse Status:', response.status);
        console.log('Response Data:', JSON.stringify(response.data, null, 2));

        if (response.data.steps && response.data.steps.some(step => step.toolName === 'execute_command' || step.toolName === 'execute_terminal_command')) {
            console.log('\n✅ SUCCESS: Agent used "execute_command" or "execute_terminal_command".');
        } else {
            console.log('\n❌ FAILURE: Agent used wrong tool or failed.');
            if (response.data.steps) console.log('Used tools:', response.data.steps.map(s => s.toolName));
        }
    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) {
            console.error('Data:', error.response.data);
        }
    }
}

verify();
