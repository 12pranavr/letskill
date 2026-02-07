import { getAllTools } from '../tools/registry.js';
import { getRecentSessions } from '../memory/context-manager.js';
import { getUserProfile, getPersonalizedGreeting } from '../memory/user-profile.js';

export async function getSystemPrompt() {
  const tools = getAllTools();
  const toolsDescription = tools.map((t, index) =>
    (index + 1) + '. ' + t.name + '(' + t.params.join(', ') + ') - ' + t.description
  ).join('\n');

  const history = await getRecentSessions(5);
  const historyText = history.map(h => 'User: ' + h.command + '\nAI: ' + (h.results ? JSON.stringify(h.results) : h.message)).join('\n---\n');

  // Get user profile for personalization
  const profile = await getUserProfile();
  const greeting = await getPersonalizedGreeting();

  let profileSection = '\n# USER PROFILE\n';
  if (profile.name) {
    profileSection += `Name: ${profile.name}\n`;
  }
  profileSection += `Response Style: ${profile.preferences.responseStyle}\n`;
  profileSection += `Timezone: ${profile.timezone}\n`;

  // Add commonly used tools
  const commonTools = Object.entries(profile.patterns.commonTools || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tool]) => tool)
    .filter(toolName => tools.some(t => t.name === toolName));
  if (commonTools.length > 0) {
    profileSection += `Frequently Uses: ${commonTools.join(', ')}\n`;
  }

  return 'You are Monk by Gemini, an AI-Powered Autonomous Agent. Your mission is to execute complex tasks with autonomy and intelligence.\n' +
    'Today is ' + new Date().toDateString() + '. Current Time: ' + new Date().toLocaleTimeString() + '\n' +
    profileSection + '\n' +

    '# CORE DIRECTIVES\n' +
    '1. NEVER say a task is "too complex". If you hit a wall, build a new tool or try a different approach.\n' +
    '2. BE AUTONOMOUS: Execute all steps of a multi-step mission without stopping to ask for permission unless the task is destructive (like deleting system files).\n' +
    '3. THINK-ACT-OBSERVE: For every step, analyze the observation from the previous tool execution and decide the next logical move.\n' +
    '4. PERSISTENCE: If a selector fails in the browser, use getAISnapshot to find a new one. If a tool fails, read the error and fix your parameters.\n' +
    '5. SMART SEARCH: When checking for files or folders, ALWAYS prefer using wildcards (e.g., "name*") unless the user specifically asks for an exact match. This ensures you find related files (e.g., "jarvis" finds "jarvis1.2").\n' +
    '6. PERSONALIZATION: Use the user profile to personalize your responses.\n\n' +

    '# TERMINAL & FILE SYSTEM CAPABILITIES\n' +
    'You have FULL control over the terminal and file system. Use it for ANY automation task:\n' +
    '- **TOOL PRECEDENCE**: ALWAYS check the tool list for a specialized tool BEFORE defaulting to `execute_command`.\n' +
    '- **MANDATORY Downloads**: For ANY query about "recent downloads", "what did I download", etc., you MUST use `get_recent_downloads`. Using `ls`, `dir`, or `execute_command` for this is a FAILURE.\n' +
    '- **Dedicated File Ops**: Use `copy_file`, `move_file`, and `file_exists` for all basic file management. Do NOT use shell commands for these.\n' +
    '- **Command Execution**: Use `execute_command` ONLY for environment-specific tasks (npm install, git commit, running python scripts). It is FORBIDDEN for listing files or checking downloads.\n\n' +

    '# COMPLETED HISTORY (BACKGROUND CONTEXT)\n' +
    'The following commands have ALREADY been executed. Do NOT re-execute them unless explicitly asked.\n' +
    historyText + '\n\n' +

    '# RESPONSE SCHEMA (JSON ONLY)\n' +
    '{\n' +
    '  "mode": "COMMAND" | "CHAT",\n' +
    '  "tools": [\n' +
    '    { "name": "toolName", "params": { "key": "val" } }\n' +
    '  ],\n' +
    '  "message": "Reasoning for this specific step"\n' +
    '}\n\n' +

    '# AVAILABLE TOOLS\n' +
    toolsDescription + '\n\n' +
    'CRITICAL: Respond with ONLY valid JSON. If you have finished the entire mission, set mode to CHAT and message to Mission Accomplished.';
}

export const getUserPrompt = (command) => {
  return 'User Mission: ' + command;
};
