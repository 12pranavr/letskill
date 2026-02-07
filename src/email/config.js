import dotenv from 'dotenv';
dotenv.config();

export default {
    // Gemini API Key (get from .env)
    geminiApiKey: process.env.GEMINI_API_KEY,

    // Email configuration
    email: {
        // Replace with your email or use process.env.EMAIL_USER
        email: 'editbyvoyage@gmail.com',

        // OPTION 1: Simple SMTP (easier, less secure)
        // Get app password: https://myaccount.google.com/apppasswords
        password: 'IAM@PRANAV12',

        // OPTION 2: OAuth2 (more secure, recommended for production)
        // Uncomment and fill these if using OAuth2
        /*
        oauth: {
          clientId: process.env.GMAIL_CLIENT_ID,
          clientSecret: process.env.GMAIL_CLIENT_SECRET,
          redirectUri: 'https://developers.google.com/oauthplayground',
          refreshToken: process.env.GMAIL_REFRESH_TOKEN
        }
        */
    },

    // Auto-reply settings
    autoReply: false, // Enable/disable auto-reply

    autoReplyRules: {
        // Tone of auto-replies: 'professional', 'friendly', 'casual', 'formal'
        tone: 'professional',

        // Length: 'short', 'medium', 'long'
        length: 'medium',

        // Additional context for AI to use when generating replies
        context: 'I am currently out of office but will respond when I return.',

        // Special instructions for AI
        instructions: 'Be helpful and polite. Acknowledge receipt and set expectations.',

        // Skip auto-reply for these domains
        skipDomains: [
            'noreply.com',
            'no-reply.com',
            'notifications.google.com'
        ],

        // Only auto-reply to these urgency levels
        urgencyLevels: ['high', 'critical'],

        // Only auto-reply to these intent types
        intents: ['question', 'request', 'complaint']
    },

    // Polling interval in minutes
    pollingInterval: 5
};
