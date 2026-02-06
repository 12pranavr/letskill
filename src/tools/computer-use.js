import screenshot from 'screenshot-desktop';
import { mouse, keyboard, Button, Key, Point } from '@nut-tree-fork/nut-js';
import fs from 'fs/promises';
import path from 'path';

// Configure nut-js
mouse.config.autoDelayMs = 50;
mouse.config.mouseSpeed = 1000;
keyboard.config.autoDelayMs = 50;

export class ComputerUse {
    constructor() {
        this.screenWidth = 0;
        this.screenHeight = 0;
        this.init();
    }

    async init() {
        // Can add resolution detection logic here if needed
    }

    /**
     * Capture screenshot and return as base64 string
     */
    async screenshot() {
        try {
            const imgBuffer = await screenshot({ format: 'png' });
            return imgBuffer.toString('base64');
        } catch (error) {
            console.error('Screenshot failed:', error);
            throw error;
        }
    }

    /**
     * Move mouse to coordinates
     */
    async mouseMove(x, y) {
        try {
            await mouse.setPosition(new Point(parseInt(x), parseInt(y)));
            return { success: true, message: `Moved mouse to (${x}, ${y})` };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Click mouse button
     */
    async click(button = 'left') {
        try {
            let btn = Button.LEFT;
            if (button === 'right') btn = Button.RIGHT;
            else if (button === 'middle') btn = Button.MIDDLE;

            await mouse.click(btn);
            return { success: true, message: `Clicked ${button} button` };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Double click
     */
    async doubleClick() {
        try {
            await mouse.doubleClick(Button.LEFT);
            return { success: true, message: `Double-clicked` };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Type text
     */
    async type(text) {
        try {
            await keyboard.type(text);
            return { success: true, message: `Typed "${text}"` };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Press specific keys (e.g. ['control', 'c'])
     */
    async keyPress(keys) {
        try {
            // Mapping helper - similar to computer-control.js
            // Simplification: Assume keys are valid nut-js Steps or mapped elsewhere
            // For now, implementing basic single key press support or using existing mapping
            // But let's reuse logic from computer-control.js via copy-paste or improved design

            // Minimal implementation for now - improve with mapping map later
            return { success: false, message: "Complex key press not yet fully implemented in primitive class" };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Scroll
     */
    async scroll(direction, amount) {
        try {
            const amt = parseInt(amount);
            if (direction === 'up') await mouse.scrollUp(amt);
            else if (direction === 'down') await mouse.scrollDown(amt);
            return { success: true, message: `Scrolled ${direction}` };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

export default new ComputerUse();
