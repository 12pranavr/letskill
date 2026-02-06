import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TASKS_FILE = path.join(__dirname, "../memory/tasks.json");

// Ensure tasks file exists
async function init() {
    try {
        await fs.access(TASKS_FILE);
    } catch {
        await fs.writeFile(TASKS_FILE, "[]", "utf-8");
    }
}

async function loadTasks() {
    await init();
    const data = await fs.readFile(TASKS_FILE, "utf-8");
    return JSON.parse(data);
}

async function saveTasks(tasks) {
    await fs.writeFile(TASKS_FILE, JSON.stringify(tasks, null, 2), "utf-8");
}

export async function addTask(title, priority = "medium") {
    const tasks = await loadTasks();
    const newTask = {
        id: Date.now().toString(),
        title,
        priority,
        status: "pending",
        created: new Date().toISOString(),
        updated: new Date().toISOString()
    };
    tasks.push(newTask);
    await saveTasks(tasks);
    return "Task added: " + title + " (ID: " + newTask.id + ")";
}

export async function listTasks(status = "all") {
    const tasks = await loadTasks();
    let filtered = tasks;
    if (status !== "all") {
        filtered = tasks.filter(t => t.status === status);
    }
    
    if (filtered.length === 0) return "No tasks found.";
    
    return filtered.map(t => 
        "[" + t.status.toUpperCase() + "] " + t.title + " (ID: " + t.id + ") - " + t.priority
    ).join("\n");
}

export async function updateTaskStatus(id, status) {
    const tasks = await loadTasks();
    const task = tasks.find(t => t.id === id);
    
    if (!task) return "Task ID " + id + " not found.";
    
    task.status = status;
    task.updated = new Date().toISOString();
    await saveTasks(tasks);
    return "Task \"" + task.title + "\" marked as " + status + ".";
}

export async function deleteTask(id) {
    let tasks = await loadTasks();
    const initialLength = tasks.length;
    tasks = tasks.filter(t => t.id !== id);
    
    if (tasks.length === initialLength) return "Task ID " + id + " not found.";
    
    await saveTasks(tasks);
    return "Task deleted.";
}
