import axios from 'axios';

async function testTerminal() {
    try {
        console.log('Testing Terminal Control Integration...');

        // Command that should trigger the terminal tool
        const payload = {
            command: "list files in the current directory using the terminal",
            sessionId: "test-session"
        };

        console.log('Sending command:', payload.command);

        const response = await axios.post('http://localhost:5000/api/command', payload);

        console.log('\nResponse Status:', response.status);
        console.log('Response Data:', JSON.stringify(response.data, null, 2));

        // Check if the tool was used and if it required approval
        if (response.data.requiresApproval) {
            console.log('\n⚠️ WARNING: Command still requires approval (Permission Level > 0).');
        } else if (response.data.steps && response.data.steps.some(step => step.tool === 'execute_terminal_command')) {
            console.log('\n✅ SUCCESS: Agent used "execute_terminal_command" tool without approval.');
        } else {
            console.log('\n⚠️ WARNING: Agent did NOT use the expected tool.');
            console.log('Response:', JSON.stringify(response.data, null, 2));
        }

    } catch (error) {
        console.error('Test Failed:', error.message);
        if (error.response) {
            console.error('Server Response:', error.response.data);
        }
    }
}

testTerminal();
