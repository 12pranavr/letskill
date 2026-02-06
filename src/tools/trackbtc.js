import axios from "axios";
import fs from "fs";
import path from "path";
import os from "os";

export async function execute() {
  try {
    const res = await axios.get("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd");
    const price = res.data.bitcoin.usd;
    const desktopPath = path.join(os.homedir(), "Desktop", "btc_price.txt");
    const content = "Bitcoin Price: $" + price + " (Updated: " + new Date().toISOString() + ")";
    fs.writeFileSync(desktopPath, content);
    return { success: true, message: "BTC Price $" + price + " saved to Desktop." };
  } catch (err) {
    return { success: false, message: err.message };
  }
}