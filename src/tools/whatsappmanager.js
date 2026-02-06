import puppeteer from 'puppeteer';

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const USER_DATA = "C:\\Users\\iampr\\AppData\\Local\\Microsoft\\Edge\\User Data";

export async function execute(params) {
  const action = params.action || 'send';
  const contact = params.contact || params.phone;
  const message = params.message;
  
  let browser;
  try {
    browser = await puppeteer.launch({ 
      headless: false, 
      executablePath: EDGE_PATH,
      userDataDir: USER_DATA,
      args: ['--start-maximized', '--profile-directory=Default']
    });
    
    const page = await browser.newPage();
    
    if (action.includes('send')) {
      const encodedMsg = encodeURIComponent(message);
      await page.goto(`https://web.whatsapp.com/send?phone=${contact}&text=${encodedMsg}`, { waitUntil: 'networkidle2' });
      await page.waitForSelector('span[data-icon="send"]', { timeout: 30000 });
      await page.click('span[data-icon="send"]');
      await new Promise(r => setTimeout(r, 2000));
      return { success: true, message: `Message sent via your Edge session.` };
    }
    return { success: false, message: "Unknown action." };
  } catch (error) {
    return { success: false, message: "Edge Session Error: " + error.message + ". (Close all Edge windows first!)" };
  } finally {
    if (browser) await browser.close();
  }
}
