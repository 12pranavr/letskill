import MonkEmailService from './monk-email-service.js';
import config from './config.js';
import { TOOLS } from '../tools/registry.js';

async function verify() {
    console.log('🧪 Starting Verification...\n');

    // 1. Check if tools are registered in registry.js
    console.log('Step 1: Checking tool registration...');
    const emailToolNames = ['send_email', 'check_emails', 'reply_email', 'search_emails'];
    const missingTools = emailToolNames.filter(name => !TOOLS[name]);

    if (missingTools.length === 0) {
        console.log('✅ All email tools are registered in registry.js');
    } else {
        console.error('❌ Missing tools in registry.js:', missingTools);
    }

    // 2. Try to initialize the service
    console.log('\nStep 2: Testing service initialization...');
    const emailService = new MonkEmailService(config);

    try {
        // We expect this might fail if credentials are not set, 
        // but we want to see if the classes load and the method exists.
        console.log('Instance created. Calling initialize()...');
        // result = await emailService.initialize();
        // Since it's a test environment without real keys, we just check if methods exist.
        if (typeof emailService.initialize === 'function' && typeof emailService.sendEmail === 'function') {
            console.log('✅ MonkEmailService methods are present.');
        } else {
            console.error('❌ MonkEmailService methods missing.');
        }
    } catch (error) {
        console.log('ℹ️ Initialization threw (expected if config is empty):', error.message);
    }

    console.log('\nVerification complete. Note: Functional testing requires real Gmail credentials in src/email/config.js');
}

verify().catch(console.error);
