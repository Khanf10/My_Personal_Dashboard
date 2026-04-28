/* ═══════════════════════════════════════════════
   Project 2 — Personal Dashboard
   Fiza Khan | Modules 2 & 3

   FEATURES COVERED:
   ─────────────────
   Module 2:
   • Functions & closures (profile state, counter)
   • Input validation with friendly error messages
   • Error handling

   Module 3:
   • Array of task objects for structured storage
   • Render with array methods (map, filter, sort)
   • reduce for stats/breakdown
   • JSON.stringify / JSON.parse for export/import
   ═══════════════════════════════════════════════ */

"use strict";

/* ─────────────────────────────────────────────
   MODULE 2 ▸ CLOSURE: Profile State Manager
   Keeps profile data private — no global vars!
───────────────────────────────────────────── */
function createProfileManager() {
    // Private state inside the closure
    let profile = {
        name:  "Your Name",
        email: "your@email.com",
        color: "#c8a96e"
    };

    return {
        // Getter
        get() {
            return { ...profile };             // return a copy, not the original
        },

        // Setter with validation — returns { ok, errors }
        update(name, email, color) {
            const errors = validateProfile(name, email);
            if (errors.name || errors.email) return { ok: false, errors };

            profile = { name: name.trim(), email: email.trim(), color };
            return { ok: true, errors: {} };
        }
    };
}

/* ─────────────────────────────────────────────
   MODULE 2 ▸ VALIDATION HELPERS
───────────────────────────────────────────── */
function validateProfile(name, email) {
    const errors = {};

    if (!name || name.trim().length < 2) {
        errors.name = "Name must be at least 2 characters.";
    } else if (name.trim().length > 60) {
        errors.name = "Name is too long (max 60 characters).";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !email.trim()) {
        errors.email = "Email address is required.";
    } else if (!emailRegex.test(email.trim())) {
        errors.email = "Please enter a valid email (e.g. name@domain.com).";
    }

    return errors;
}

function validateTask(text) {
    if (!text || text.trim().length === 0) return "Please enter a task description.";
    if (text.trim().length < 3)            return "Task must be at least 3 characters.";
    if (text.trim().length > 120)          return "Task is too long (max 120 characters).";
    return null; // no error
}

/* ─────────────────────────────────────────────
   MODULE 3 ▸ TASK DATA STORE
   Array of task objects — the data layer
───────────────────────────────────────────── */
let tasks = [];       // array of task objects
let nextId = 1;       // simple unique ID counter (also a closure pattern)
let currentFilter = "all";
let currentSort   = "newest";

// Task object shape:
// { id, text, priority, category, done, createdAt }

function createTask(text, priority, category) {
    return {
        id:        nextId++,
        text:      text.trim(),
        priority,
        category,
        done:      false,
        createdAt: Date.now()
    };
}

/* ─────────────────────────────────────────────
   ARRAY METHODS ▸ filter, sort, map, reduce
───────────────────────────────────────────── */

// filter() — returns tasks matching the active filter
function getFilteredTasks() {
    return tasks.filter(task => {
        if (currentFilter === "all")     return true;
        if (currentFilter === "pending") return !task.done;
        if (currentFilter === "done")    return task.done;
        // category filter
        return task.category === currentFilter;
    });
}

// sort() — sorts filtered list by chosen criteria
function getSortedTasks(filtered) {
    const priorityOrder = { high: 0, medium: 1, low: 2 };

    return [...filtered].sort((a, b) => {
        switch (currentSort) {
            case "newest":   return b.createdAt - a.createdAt;
            case "oldest":   return a.createdAt - b.createdAt;
            case "priority": return priorityOrder[a.priority] - priorityOrder[b.priority];
            case "az":       return a.text.localeCompare(b.text);
            default:         return 0;
        }
    });
}

// reduce() — compute stats (total, done, pending)
function getStats() {
    return tasks.reduce((acc, task) => {
        acc.total++;
        task.done ? acc.done++ : acc.pending++;
        return acc;
    }, { total: 0, done: 0, pending: 0 });
}

// reduce() — category breakdown for progress bars
function getCategoryBreakdown() {
    const categories = ["work", "personal", "study", "health"];
    const icons = { work: "💼", personal: "🏠", study: "📚", health: "💪" };

    return categories.map(cat => {
        const catTasks = tasks.filter(t => t.category === cat);
        const done     = catTasks.filter(t => t.done).length;
        return {
            label:   `${icons[cat]} ${cat.charAt(0).toUpperCase() + cat.slice(1)}`,
            total:   catTasks.length,
            done,
            percent: catTasks.length ? Math.round((done / catTasks.length) * 100) : 0
        };
    }).filter(c => c.total > 0);   // hide empty categories
}

/* ─────────────────────────────────────────────
   MODULE 3 ▸ JSON INTEGRATION
   stringify = "save to storage" simulation
   parse     = "load from storage" simulation
───────────────────────────────────────────── */
function exportTasksToJSON() {
    return JSON.stringify(tasks, null, 2);
}

function importTasksFromJSON(jsonString) {
    const parsed = JSON.parse(jsonString);   // throws if invalid — caught by caller

    if (!Array.isArray(parsed)) throw new Error("JSON must be an array of tasks.");

    // Validate each task object has required fields
    parsed.forEach((t, i) => {
        if (typeof t.text !== "string") throw new Error(`Task at index ${i} is missing a "text" field.`);
    });

    tasks  = parsed;
    nextId = tasks.reduce((max, t) => Math.max(max, t.id || 0), 0) + 1;
}

/* ─────────────────────────────────────────────
   RENDER FUNCTIONS
───────────────────────────────────────────── */
function renderTasks() {
    const list       = document.getElementById("taskList");
    const emptyState = document.getElementById("emptyState");
    const filtered   = getFilteredTasks();
    const sorted     = getSortedTasks(filtered);

    list.innerHTML = "";

    if (sorted.length === 0) {
        emptyState.style.display = "block";
    } else {
        emptyState.style.display = "none";

        // map() — turn each task object into an <li> element
        sorted.map(task => {
            const li = document.createElement("li");
            li.className = `task-item${task.done ? " done" : ""}`;
            li.dataset.id = task.id;
            li.innerHTML = `
                <input type="checkbox" class="task-check" ${task.done ? "checked" : ""}
                       aria-label="Mark '${escapeHTML(task.text)}' complete"
                       title="Toggle complete">
                <span class="task-text">${escapeHTML(task.text)}</span>
                <span class="task-meta">
                    <span class="task-badge badge--${task.priority}">${task.priority}</span>
                    <button class="btn btn--danger" aria-label="Delete task" title="Delete">✕</button>
                </span>
            `;
            list.appendChild(li);
        });
    }

    renderStats();
    renderBreakdown();
}

function renderStats() {
    const { total, done, pending } = getStats();
    document.getElementById("statTotal").textContent   = total;
    document.getElementById("statDone").textContent    = done;
    document.getElementById("statPending").textContent = pending;
}

function renderBreakdown() {
    const container  = document.getElementById("breakdownList");
    const breakdown  = getCategoryBreakdown();

    if (breakdown.length === 0) {
        container.innerHTML = `<p class="breakdown-empty">Add tasks to see your breakdown.</p>`;
        return;
    }

    container.innerHTML = breakdown.map(c => `
        <div class="breakdown-row">
            <div class="breakdown-label">
                <span>${c.label}</span>
                <strong>${c.done}/${c.total}</strong>
            </div>
            <div class="breakdown-bar-bg">
                <div class="breakdown-bar-fill" style="width:${c.percent}%"></div>
            </div>
        </div>
    `).join("");
}

/* ─────────────────────────────────────────────
   ACTIVITY LOG
───────────────────────────────────────────── */
function logActivity(message, type = "info") {
    const log = document.getElementById("activityLog");
    const li  = document.createElement("li");
    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    li.className = `log-item log-item--${type}`;
    li.textContent = `[${now}] ${message}`;
    log.prepend(li);           // newest at top

    // Keep only last 20 entries
    while (log.children.length > 20) {
        log.removeChild(log.lastChild);
    }
}

/* ─────────────────────────────────────────────
   TOAST NOTIFICATION
───────────────────────────────────────────── */
let toastTimer;

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
function escapeHTML(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function showFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input)  input.classList.add("input--error");
    if (error)  error.textContent = message;
}

function clearFieldError(inputId, errorId) {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (input)  input.classList.remove("input--error");
    if (error)  error.textContent = "";
}

/* ─────────────────────────────────────────────
   PROFILE: Wire-up
───────────────────────────────────────────── */
const profileManager = createProfileManager();   // CLOSURE instantiated here

function renderProfile() {
    const p = profileManager.get();
    document.getElementById("displayName").textContent  = p.name;
    document.getElementById("displayEmail").textContent = p.email;
    document.getElementById("profileCard").style.backgroundColor = p.color + "18"; // tint
}

document.getElementById("updateProfileBtn").addEventListener("click", () => {
    const name  = document.getElementById("nameInput").value;
    const email = document.getElementById("emailInput").value;
    const color = document.getElementById("colorInput").value;

    // Clear previous errors
    clearFieldError("nameInput",  "nameError");
    clearFieldError("emailInput", "emailError");
    document.getElementById("profileSuccess").textContent = "";

    const result = profileManager.update(name, email, color);

    if (!result.ok) {
        // Show inline validation messages
        if (result.errors.name)  showFieldError("nameInput",  "nameError",  result.errors.name);
        if (result.errors.email) showFieldError("emailInput", "emailError", result.errors.email);
        return;
    }

    renderProfile();
    document.getElementById("profileSuccess").textContent = "✓ Profile updated successfully!";
    logActivity(`Profile updated — name set to "${profileManager.get().name}"`, "profile");
    showToast("Profile updated! ✓");

    // Animate profile card
    const card = document.getElementById("profileCard");
    card.style.animation = "none";
    void card.offsetWidth;
    card.style.animation = "";
});

// Clear errors on input
["nameInput", "emailInput"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
        const errorId = id === "nameInput" ? "nameError" : "emailError";
        clearFieldError(id, errorId);
        document.getElementById("profileSuccess").textContent = "";
    });
});

/* ─────────────────────────────────────────────
   TASKS: Add Task
───────────────────────────────────────────── */
document.getElementById("addTaskBtn").addEventListener("click", () => {
    const text     = document.getElementById("taskInput").value;
    const priority = document.getElementById("taskPriority").value;
    const category = document.getElementById("taskCategory").value;

    clearFieldError("taskInput", "taskError");

    const error = validateTask(text);
    if (error) {
        showFieldError("taskInput", "taskError", error);
        return;
    }

    const task = createTask(text, priority, category);
    tasks.push(task);

    document.getElementById("taskInput").value = "";
    renderTasks();

    logActivity(`Added: "${task.text}" [${task.priority}]`, "add");
    showToast("Task added! ✓");
});

// Allow Enter key to add task
document.getElementById("taskInput").addEventListener("keydown", e => {
    if (e.key === "Enter") document.getElementById("addTaskBtn").click();
});

// Clear task error on input
document.getElementById("taskInput").addEventListener("input", () => {
    clearFieldError("taskInput", "taskError");
});

/* ─────────────────────────────────────────────
   TASKS: Toggle Done & Delete (event delegation)
───────────────────────────────────────────── */
document.getElementById("taskList").addEventListener("click", e => {
    const li = e.target.closest(".task-item");
    if (!li) return;
    const id = parseInt(li.dataset.id, 10);

    // Toggle checkbox
    if (e.target.classList.contains("task-check")) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.done = !task.done;
            renderTasks();
            logActivity(
                `${task.done ? "Completed" : "Reopened"}: "${task.text}"`,
                task.done ? "done" : "info"
            );
        }
    }

    // Delete button
    if (e.target.classList.contains("btn--danger")) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            tasks = tasks.filter(t => t.id !== id);   // filter() to remove
            renderTasks();
            logActivity(`Deleted: "${task.text}"`, "delete");
            showToast("Task deleted.");
        }
    }
});

/* ─────────────────────────────────────────────
   TASKS: Filter tabs
───────────────────────────────────────────── */
document.getElementById("filterTabs").addEventListener("click", e => {
    if (!e.target.classList.contains("filter-tab")) return;

    document.querySelectorAll(".filter-tab").forEach(btn => btn.classList.remove("active"));
    e.target.classList.add("active");

    currentFilter = e.target.dataset.filter;
    renderTasks();
});

/* ─────────────────────────────────────────────
   TASKS: Sort
───────────────────────────────────────────── */
document.getElementById("sortSelect").addEventListener("change", e => {
    currentSort = e.target.value;
    renderTasks();
});

/* ─────────────────────────────────────────────
   MODULE 3 ▸ JSON EXPORT
───────────────────────────────────────────── */
document.getElementById("exportBtn").addEventListener("click", () => {
    const jsonString = exportTasksToJSON();
    document.getElementById("jsonArea").value = jsonString;
    document.getElementById("jsonError").textContent = "";
    logActivity("Tasks exported to JSON.", "info");
    showToast("Exported to JSON ✓");
});

/* ─────────────────────────────────────────────
   MODULE 3 ▸ JSON IMPORT
───────────────────────────────────────────── */
document.getElementById("importBtn").addEventListener("click", () => {
    const raw = document.getElementById("jsonArea").value.trim();
    document.getElementById("jsonError").textContent = "";

    if (!raw) {
        document.getElementById("jsonError").textContent = "Please paste JSON into the text area first.";
        return;
    }

    try {
        importTasksFromJSON(raw);
        renderTasks();
        logActivity(`Imported ${tasks.length} task(s) from JSON.`, "add");
        showToast(`Imported ${tasks.length} task(s) ✓`);
    } catch (err) {
        document.getElementById("jsonError").textContent =
            `Invalid JSON: ${err.message}`;
    }
});

/* ─────────────────────────────────────────────
   DATE in header
───────────────────────────────────────────── */
document.getElementById("headerDate").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year:    "numeric",
        month:   "long",
        day:     "numeric"
    });

/* ─────────────────────────────────────────────
   INIT — seed a couple of demo tasks so the
   dashboard looks lively on first load
───────────────────────────────────────────── */
(function init() {
    const seeds = [
        { text: "Review Module 3 assignment notes",   priority: "high",   category: "study"    },
        { text: "Morning jog – 30 minutes",            priority: "medium", category: "health"   },
        { text: "Reply to team Slack messages",        priority: "high",   category: "work"     },
        { text: "Grocery shopping",                    priority: "low",    category: "personal" }
    ];

    seeds.forEach(s => tasks.push(createTask(s.text, s.priority, s.category)));
    tasks[2].done = true;   // mark one as already done

    renderProfile();
    renderTasks();
    logActivity("Dashboard initialized with demo tasks.", "info");
})();

const express = require('express');
const app = express();

// Environment variable with fallback
const greeting = process.env.GREETING || 'Hello from your deployed app!';

app.get('/api/message', (req, res) => {
  res.json({ message: greeting });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
