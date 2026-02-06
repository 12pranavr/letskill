import computerUse from '../tools/computer-use.js';
import GeminiClient from '../ai/gemini-client.js';

export class VisionActionLoop {
    constructor(geminiClient) {
        this.ai = geminiClient;
        this.maxSteps = 20; // Safety limit
    }

    async executeGoal(goal, chatId, bot) {
        let step = 0;
        let history = []; // Keep track of actions

        await bot.sendMessage(chatId, '👁️ **Vision Mode Activated**: I am looking at your screen...');

        while (step < this.maxSteps) {
            // 1. Capture Screen
            try {
                const screenshotBase64 = await computerUse.screenshot();

                // 2. Plan (Send Screen + Goal + History to AI)
                // We construct a specific prompt for the Vision Loop
                const visionPrompt = this.constructVisionPrompt(goal, history);

                const aiResponse = await this.ai.processCommand(visionPrompt, screenshotBase64);

                // 3. Parse Response
                if (!aiResponse.tools || aiResponse.tools.length === 0) {
                    if (aiResponse.message) {
                        // Likely a question or final message
                        await bot.sendMessage(chatId, `🤖 ${aiResponse.message}`);
                        if (aiResponse.mode === 'CHAT' && (aiResponse.message.includes('Mission Accomplished') || aiResponse.message.includes('done'))) {
                            break;
                        }
                    }
                    // If no tools and no done message, maybe retry (handled by gemini-client usually but here we loop)
                }

                // 4. Execute Actions
                if (aiResponse.tools) {
                    for (const tool of aiResponse.tools) {
                        const result = await this.executePrimitive(tool);

                        // Add to history
                        history.push({
                            action: tool.name,
                            params: tool.params,
                            result: result.success ? 'Success' : `Failed: ${result.error}`
                        });

                        // Feedback to user
                        await bot.sendMessage(chatId, `🖱️ **Action**: ${tool.name} ${JSON.stringify(tool.params)}`);
                    }
                }

                step++;

            } catch (error) {
                console.error('Vision Loop Error:', error);
                await bot.sendMessage(chatId, `❌ **Vision Error**: ${error.message}`);
                break;
            }
        }
    }

    constructVisionPrompt(goal, history) {
        return `
# VISION CONTROL MODE
You are an AI Agent capable of seeing the computer screen and controlling the mouse/keyboard.

## GOAL
${goal}

## HISTORY
${history.map(h => `- ${h.action}(${JSON.stringify(h.params)}) -> ${h.result}`).join('\n')}

## INSTRUCTIONS
1. Analyze the attached screenshot.
2. Determine the next SINGLE action to take to achieve the goal.
3. Return a JSON object with the tool to execute.

## AVAILABLE TOOLS (Primitives)
- computerUse.mouseMove(x, y)
- computerUse.click(button="left")
- computerUse.type(text)
- computerUse.scroll(direction="down", amount=100)
// Note: We use the existing tool schema but map to these internally if needed, 
// or optimally, we just ask the AI to use 'mouseMove' and we handle it.

Use the tool format:
{
  "mode": "COMMAND",
  "tools": [ { "name": "mouseMove", "params": { "x": 500, "y": 300 } } ],
  "message": "Moving to the File menu..."
}

If the goal is achieved, send mode: CHAT and message: "Mission Accomplished".
`;
    }

    async executePrimitive(tool) {
        const { name, params } = tool;
        if (name === 'mouseMove') return await computerUse.mouseMove(params.x, params.y);
        if (name === 'click') return await computerUse.click(params.button);
        if (name === 'type') return await computerUse.type(params.text);
        if (name === 'scroll') return await computerUse.scroll(params.direction, params.amount);

        return { success: false, error: 'Unknown primitive' };
    }
}
