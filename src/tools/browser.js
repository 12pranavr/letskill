import puppeteer from 'puppeteer';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const USER_DATA = "C:\\Users\\iampr\\AppData\\Local\\Microsoft\\Edge\\User Data";

let browserInstance = null;
let pageInstance = null;

async function isEdgeRunning() {
    try {
        const { stdout } = await execAsync(
            'Get-Process -Name msedge -ErrorAction SilentlyContinue | Select-Object -First 1',
            { shell: 'powershell.exe' }
        );
        return stdout.trim().length > 0;
    } catch {
        return false;
    }
}

async function closeAllEdge() {
    try {
        console.log('[Browser] Terminating all Edge processes...');
        await execAsync(
            'Stop-Process -Name msedge -Force -ErrorAction SilentlyContinue',
            { shell: 'powershell.exe' }
        );

        // Wait longer for processes to fully terminate
        await new Promise(resolve => setTimeout(resolve, 5000));

        // Verify Edge is actually closed
        let retries = 0;
        while (retries < 3) {
            const stillRunning = await isEdgeRunning();
            if (!stillRunning) {
                console.log('[Browser] All Edge processes terminated successfully.');
                return { success: true };
            }
            console.log(`[Browser] Edge still running, waiting... (attempt ${retries + 1}/3)`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            retries++;
        }

        // If still running after retries, return error
        const stillRunning = await isEdgeRunning();
        if (stillRunning) {
            return { success: false, error: 'Edge processes did not terminate after multiple attempts' };
        }

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

async function getPage(headless = true) {
    // If browser is already running from our automation, just return the page
    if (browserInstance && browserInstance.isConnected()) {
        return pageInstance;
    }

    // Only check and close Edge if we're launching a NEW browser instance
    const edgeRunning = await isEdgeRunning();
    if (edgeRunning) {
        console.log('[Browser] Edge is running. Closing all Edge instances for automation...');
        const closeResult = await closeAllEdge();
        if (!closeResult.success) {
            throw new Error('Failed to close existing Edge instances: ' + closeResult.error);
        }
    }

    // Launch new browser instance
    browserInstance = await puppeteer.launch({
        headless: headless ? "new" : false,
        executablePath: EDGE_PATH,
        userDataDir: USER_DATA,
        defaultViewport: null,
        args: [
            '--start-maximized',
            '--no-sandbox',
            '--profile-directory=Default',
            // Add remote debugging port if needed for advanced control
            // '--remote-debugging-port=9222' 
        ]
    });
    const pages = await browserInstance.pages();
    pageInstance = pages.length > 0 ? pages[0] : await browserInstance.newPage();

    return pageInstance;
}

// ... unchanged helpers ...

// ===== END HELPER FUNCTIONS =====


export async function openBrowser({ url, headless = false }) {
    try {
        const fullUrl = url.startsWith('http') ? url : 'https://' + url;
        // Logic to determine headless preference. Default to false (visible) if not specified
        // But the user requested "Headless Edge Browser". Ideally the agent decides.
        // We will default to visible unless instructed otherwise, but allow `headless: true`
        const page = await getPage(headless);
        await page.goto(fullUrl, { waitUntil: 'networkidle2' });
        return { success: true, message: `Opened ${fullUrl} in ${headless ? 'HEADLESS' : 'VISIBLE'} Edge session.` };
    } catch (error) {
        return { success: false, message: 'Edge Error: ' + error.message + '. (Make sure all Edge windows are closed!)' };
    }
}

export async function searchWeb({ query }) {
    try {
        const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        return await openBrowser({ url });
    } catch (error) {
        return { success: false, message: 'Search Error: ' + error.message };
    }
}

export async function getAISnapshot() {
    try {
        const page = await getPage();
        const elements = await page.evaluate(() => {
            const interactables = [];
            const sel = 'a, button, input, select, textarea, [role="button"]';
            document.querySelectorAll(sel).forEach((el, i) => {
                const rect = el.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                    interactables.push({
                        id: i,
                        tag: el.tagName,
                        text: el.innerText || el.value || el.placeholder || el.ariaLabel || '',
                        type: el.type || ''
                    });
                }
            });
            return interactables.slice(0, 50);
        });
        const formatted = elements.map(el => `[${el.id}] ${el.tag}: "${el.text.trim()}"`).join('\n');
        return { success: true, message: 'Snapshot:\n' + formatted };
    } catch (error) {
        return { success: false, message: 'Snapshot Error: ' + error.message };
    }
}

export async function browserClick({ id, selector, text }) {
    try {
        const page = await getPage();

        // If text is provided, find by text
        if (text) {
            const element = await findElementByText(page, text);
            if (!element) {
                return { success: false, message: `Element with text "${text}" not found` };
            }
            await smartClick(page, element);
            return { success: true, message: `Clicked element: "${text}"` };
        }

        // If selector is provided, use it
        if (selector) {
            await smartClick(page, selector);
            return { success: true, message: `Clicked: ${selector}` };
        }

        // Fallback to ID-based selection (legacy)
        await page.evaluate((id) => {
            const sel = 'a, button, input, select, textarea, [role="button"]';
            const el = document.querySelectorAll(sel)[id];
            if (el) el.click();
        }, id);
        return { success: true, message: 'Clicked element ' + id };
    } catch (e) {
        return { success: false, message: 'Click Error: ' + e.message };
    }
}

export async function clickByText({ text }) {
    try {
        const page = await getPage();
        const element = await findElementByText(page, text);

        if (!element) {
            return {
                success: false,
                message: `Could not find clickable element with text: "${text}". Try using getAISnapshot to see available elements.`
            };
        }

        await smartClick(page, element);
        return { success: true, message: `Successfully clicked: "${text}"` };
    } catch (error) {
        return { success: false, message: 'clickByText Error: ' + error.message };
    }
}

export async function browserType({ id, selector, text, value }) {
    try {
        const page = await getPage();
        const textToType = value || text;

        // If selector is provided, use smartType
        if (selector) {
            await smartType(page, selector, textToType);
            return { success: true, message: `Typed into: ${selector}` };
        }

        // Fallback to ID-based selection (legacy)
        await page.evaluate((id, text) => {
            const sel = 'a, button, input, select, textarea, [role="button"]';
            const el = document.querySelectorAll(sel)[id];
            if (el) {
                el.value = text;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }, id, textToType);
        return { success: true, message: 'Typed text into element ' + id };
    } catch (e) {
        return { success: false, message: 'Type Error: ' + e.message };
    }
}

export async function browserRead() {
    try {
        const page = await getPage();
        const content = await page.evaluate(() => document.body.innerText);
        return { success: true, message: content.substring(0, 3000) };
    } catch (e) {
        return { success: false, message: 'Read Error: ' + e.message };
    }
}

export async function browserScreenshot({ filename }) {
    try {
        const page = await getPage();
        const filePath = path.join(process.cwd(), filename || `screenshot_${Date.now()}.png`);
        await page.screenshot({ path: filePath });
        return { success: true, message: 'Screenshot saved to ' + filePath };
    } catch (e) {
        return { success: false, message: 'Screenshot Error: ' + e.message };
    }
}

export async function downloadFile({ url, destination }) {
    return { success: false, message: 'Download tool not implemented yet.' };
}