import fs from "fs/promises";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import { fileURLToPath } from "url";

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TOOLS_DIR = path.join(__dirname, "../tools");

export async function createSkill({ name, description, code, dependencies }) {
    try {
        console.log("Creating new skill: " + name + "...");

        // 1. Install Dependencies
        if (dependencies && dependencies.length > 0) {
            console.log("Installing dependencies: " + dependencies.join(", "));
            await execAsync("npm install " + dependencies.join(" "), { cwd: path.join(__dirname, "../../") });
        }

        // 2. Write Tool File
        const toolFileName = name.toLowerCase().replace(/\s+/g, "-") + ".js";
        const toolFilePath = path.join(TOOLS_DIR, toolFileName);
        
        await fs.writeFile(toolFilePath, code, "utf-8");
        console.log("Skill code written to " + toolFileName);

        // 3. Register in Registry
        const registryPath = path.join(TOOLS_DIR, "registry.js");
        let registryContent = await fs.readFile(registryPath, "utf-8");

        // Add import
        const importName = name.replace(/[^a-zA-Z0-9]/g, "");
        const importStatement = "import * as " + importName + " from './" + toolFileName + "';\n";
        if (!registryContent.includes(importStatement)) {
            registryContent = importStatement + registryContent;
        }

        // Add to TOOLS object
        const toolEntry = "\n    " + name + ": {\n" +
            "        fn: " + importName + ".execute,\n" +
            "        description: '" + description + "',\n" +
            "        permissionLevel: 1,\n" +
            "        params: ['params']\n" +
            "    },";
        
        // Find the last closing brace of the TOOLS object and insert before it
        const toolsEndIndex = registryContent.lastIndexOf("};");
        if (toolsEndIndex !== -1) {
            registryContent = registryContent.slice(0, toolsEndIndex) + toolEntry + "\n" + registryContent.slice(toolsEndIndex);
        }

        await fs.writeFile(registryPath, registryContent, "utf-8");
        
        return {
            success: true,
            message: "Skill " + name + " created. Restart server to activate."
        };

    } catch (error) {
        return {
            success: false,
            message: "Failed to create skill: " + error.message
        };
    }
}
