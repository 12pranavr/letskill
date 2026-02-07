import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROFILE_FILE = path.join(__dirname, 'user-profile.json');

let userProfile = {
    name: null,
    timezone: 'Asia/Kolkata', // IST

    // Favorites: User's preferred things
    favorites: {
        music: [],      // Songs, artists, genres
        food: [],       // Favorite foods
        apps: [],       // Favorite applications
        places: [],     // Favorite locations
        activities: []  // Favorite things to do
    },

    // Interests: Topics user cares about
    interests: [],

    // Habits: Learned behavioral patterns
    habits: {
        wakeTime: null,
        sleepTime: null,
        workHours: [],      // [start, end] in hours
        breakTimes: [],     // Array of typical break times
        activeHours: []     // Hours when most active
    },

    // Context: Current life situation
    context: {
        currentProjects: [],
        goals: [],
        concerns: []
    },

    // Tastes: Preference profiles
    tastes: {
        communicationStyle: 'casual', // casual, professional, friendly, concise
        musicGenre: [],
        contentPreferences: []
    },

    // Interaction Statistics
    interactionStats: {
        totalCommands: 0,
        peakHours: {},              // { hour: count }
        averageSessionLength: 0,
        preferredFeatures: {},      // { feature: usageCount }
        lastActive: null,
        firstUsed: new Date().toISOString()
    },

    // Legacy fields
    preferences: {
        responseStyle: 'balanced',
        language: 'en',
        theme: 'dark'
    },
    patterns: {
        commonTools: {},
        commandHistory: [],
        timePatterns: {}
    },
    metadata: {
        created: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
    }
};

async function loadProfile() {
    try {
        const data = await fs.readFile(PROFILE_FILE, 'utf-8');
        userProfile = JSON.parse(data);
    } catch (error) {
        console.log('Creating new user profile');
        await saveProfile();
    }
}

async function saveProfile() {
    try {
        userProfile.metadata.lastUpdated = new Date().toISOString();
        await fs.writeFile(PROFILE_FILE, JSON.stringify(userProfile, null, 2), 'utf-8');
    } catch (error) {
        console.error('Failed to save user profile:', error);
    }
}

export async function setUserName(name) {
    if (typeof name === 'object' && name.name) {
        name = name.name;
    }
    userProfile.name = String(name);
    await saveProfile();
    return { success: true, message: `Nice to meet you, ${name}! I'll remember that.` };
}

export async function setPreference(key, value) {
    if (userProfile.preferences.hasOwnProperty(key)) {
        userProfile.preferences[key] = value;
        await saveProfile();
        return { success: true, message: `Preference ${key} updated to ${value}` };
    }
    return { success: false, message: `Unknown preference: ${key}` };
}

export async function recordToolUsage(toolName) {
    if (!userProfile.patterns.commonTools[toolName]) {
        userProfile.patterns.commonTools[toolName] = 0;
    }
    userProfile.patterns.commonTools[toolName]++;

    // Track time patterns
    const hour = new Date().getHours();
    if (!userProfile.patterns.timePatterns[hour]) {
        userProfile.patterns.timePatterns[hour] = 0;
    }
    userProfile.patterns.timePatterns[hour]++;

    await saveProfile();
}

export async function recordCommand(command) {
    userProfile.patterns.commandHistory.push({
        command,
        timestamp: new Date().toISOString()
    });

    // Keep only last 100 commands
    if (userProfile.patterns.commandHistory.length > 100) {
        userProfile.patterns.commandHistory.shift();
    }

    await saveProfile();
}

export async function getUserProfile() {
    await loadProfile();
    return userProfile;
}

export async function getPersonalizedGreeting() {
    await loadProfile();
    const hour = new Date().getHours();
    let timeGreeting = 'Hello';

    if (hour < 12) timeGreeting = 'Good morning';
    else if (hour < 17) timeGreeting = 'Good afternoon';
    else timeGreeting = 'Good evening';

    const name = userProfile.name || 'there';
    return `${timeGreeting}, ${name}!`;
}

export async function getMostUsedTools(limit = 5) {
    await loadProfile();
    const sorted = Object.entries(userProfile.patterns.commonTools)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit);
    return sorted.map(([tool, count]) => ({ tool, count }));
}

export async function suggestAutomation() {
    await loadProfile();
    const mostUsed = await getMostUsedTools(3);

    if (mostUsed.length === 0) return null;

    // Simple heuristic: if a tool is used frequently, suggest automation
    const topTool = mostUsed[0];
    if (topTool.count > 5) {
        return {
            suggestion: `You've used ${topTool.tool} ${topTool.count} times. Would you like me to create an automation for it?`,
            tool: topTool.tool
        };
    }

    return null;
}

// === NEW LONG-TERM MEMORY FUNCTIONS ===

export async function addFavorite(category, item) {
    await loadProfile();
    if (!userProfile.favorites[category]) {
        return { success: false, message: `Invalid category: ${category}` };
    }

    // Avoid duplicates
    if (!userProfile.favorites[category].includes(item)) {
        userProfile.favorites[category].push(item);
        await saveProfile();
        return { success: true, message: `Added "${item}" to your favorite ${category}!` };
    }

    return { success: true, message: `"${item}" is already in your favorites.` };
}

export async function addInterest(topic) {
    await loadProfile();
    if (!userProfile.interests.includes(topic)) {
        userProfile.interests.push(topic);
        await saveProfile();
        return { success: true, message: `Noted your interest in ${topic}!` };
    }
    return { success: true, message: `Already tracking your interest in ${topic}.` };
}

export async function updateHabit(habitType, value) {
    await loadProfile();
    if (userProfile.habits.hasOwnProperty(habitType)) {
        userProfile.habits[habitType] = value;
        await saveProfile();
        return { success: true, message: `Updated habit: ${habitType}` };
    }
    return { success: false, message: `Unknown habit type: ${habitType}` };
}

export async function setContext(field, data) {
    await loadProfile();
    if (userProfile.context.hasOwnProperty(field)) {
        if (Array.isArray(userProfile.context[field])) {
            if (!userProfile.context[field].includes(data)) {
                userProfile.context[field].push(data);
            }
        } else {
            userProfile.context[field] = data;
        }
        await saveProfile();
        return { success: true, message: `Updated context: ${field}` };
    }
    return { success: false, message: `Unknown context field: ${field}` };
}

export async function recordInteraction() {
    await loadProfile();
    userProfile.interactionStats.totalCommands++;
    userProfile.interactionStats.lastActive = new Date().toISOString();

    const hour = new Date().getHours();
    if (!userProfile.interactionStats.peakHours[hour]) {
        userProfile.interactionStats.peakHours[hour] = 0;
    }
    userProfile.interactionStats.peakHours[hour]++;

    await saveProfile();
}

// Initialize on module load
loadProfile();

export default {
    setUserName,
    setPreference,
    recordToolUsage,
    recordCommand,
    getUserProfile,
    getPersonalizedGreeting,
    getMostUsedTools,
    suggestAutomation,
    // New functions
    addFavorite,
    addInterest,
    updateHabit,
    setContext,
    recordInteraction
};
