// ============================================
//   DO IT NOW - Full Screen Chrome Extension
// ============================================

// ── Particle background ──────────────────────
const canvas = document.getElementById("bg-canvas");
const ctx = canvas.getContext("2d");
let particles = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function initParticles() {
  particles = [];
  for (let i = 0; i < 60; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.4 + 0.1,
    });
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0) p.x = canvas.width;
    if (p.x > canvas.width) p.x = 0;
    if (p.y < 0) p.y = canvas.height;
    if (p.y > canvas.height) p.y = 0;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(232,255,71,${p.alpha})`;
    ctx.fill();
  });
  // Draw faint connection lines
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 120) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = `rgba(232,255,71,${0.05 * (1 - dist / 120)})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(animateParticles);
}

resizeCanvas();
initParticles();
animateParticles();
window.addEventListener("resize", () => {
  resizeCanvas();
  initParticles();
});

// ── Storage ──────────────────────────────────
const STORAGE_KEY = "doitnow_tasks_v2";

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : getDefaultTasks();
  } catch (e) {
    return getDefaultTasks();
  }
}

function saveTasks(t) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
}

function getDefaultTasks() {
  return [
    {
      id: 1,
      name: "Project 50%",
      deadline: "2026-03-03",
      priority: 1,
      done: true,
    },
    { id: 2, name: "Python classwork", deadline: "", priority: 2, done: false },
    { id: 3, name: "RS assignment", deadline: "", priority: 3, done: false },
    { id: 4, name: "AAI practicals", deadline: "", priority: 4, done: false },
  ];
}

let tasks = loadTasks();
let nextId = Math.max(...tasks.map((t) => t.id), 0) + 1;
let searchQuery = "";

// ── Date/time ────────────────────────────────
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function updateClock() {
  const now = new Date();
  let h = now.getHours(),
    m = now.getMinutes(),
    s = now.getSeconds();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const pad = (n) => String(n).padStart(2, "0");
  document.getElementById("time-display").textContent = `${pad(h)}:${pad(m)}`;
  document.getElementById("date-display").textContent =
    `${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
  document.getElementById("day-display").textContent = DAYS[now.getDay()];
}
setInterval(updateClock, 1000);
updateClock();

// ── Deadline helpers ─────────────────────────
function deadlineDiff(str) {
  if (!str) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dl = new Date(str + "T00:00:00");
  return Math.round((dl - today) / 86400000);
}

function deadlineClass(str) {
  const d = deadlineDiff(str);
  if (d === null) return "dl-none";
  if (d < 0) return "dl-overdue";
  if (d <= 2) return "dl-urgent";
  if (d <= 5) return "dl-soon";
  if (d <= 10) return "dl-medium";
  if (d <= 20) return "dl-safe";
  return "dl-far";
}

function deadlineLabel(str) {
  const d = deadlineDiff(str);
  if (d === null) return "— no deadline";
  const fmt = () => {
    const dt = new Date(str + "T00:00:00");
    return `${dt.getDate()}-${dt.getMonth() + 1}-${String(dt.getFullYear()).slice(2)}`;
  };
  if (d < 0) return `${fmt()} ⚠ overdue`;
  if (d === 0) return "⚡ Today!";
  if (d === 1) return "⏰ Tomorrow";
  if (d <= 5) return `${fmt()} · ${d}d left`;
  return fmt();
}

const PRIORITY_LABELS = [
  "",
  "🔴 High",
  "🟠 Med-High",
  "🟡 Medium",
  "🟢 Low-Med",
  "🔵 Low",
];

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Render ───────────────────────────────────
function render() {
  const q = searchQuery.toLowerCase();
  const filtered = q
    ? tasks.filter((t) => t.name.toLowerCase().includes(q))
    : tasks;

  const active = filtered
    .filter((t) => !t.done)
    .sort((a, b) => a.priority - b.priority);
  const done = filtered.filter((t) => t.done);
  const allDone = tasks.filter((t) => t.done);
  const allActive = tasks.filter((t) => !t.done);

  // Sidebar stats
  document.getElementById("stat-done").textContent = allDone.length;
  document.getElementById("stat-remaining").textContent = allActive.length;
  document.getElementById("stat-total").textContent = tasks.length;

  // Radial progress
  const pct = tasks.length
    ? Math.round((allDone.length / tasks.length) * 100)
    : 0;
  const circumference = 314;
  const offset = circumference - (pct / 100) * circumference;
  document.getElementById("radial-fill").style.strokeDashoffset = offset;
  document.getElementById("radial-pct").textContent = pct + "%";

  // Column counts
  document.getElementById("todo-count").textContent = active.length;
  document.getElementById("done-count").textContent = done.length;

  // TODO column
  const todoList = document.getElementById("todo-list");
  todoList.innerHTML = "";
  if (active.length === 0) {
    todoList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${q ? "🔍" : "🎉"}</div>
        <div class="empty-text">${q ? "No matching tasks" : "All tasks completed!<br/>Add a new one to get started."}</div>
      </div>`;
  } else {
    active.forEach((task, i) => {
      const dlClass = deadlineClass(task.deadline);
      const dlLabel = deadlineLabel(task.deadline);
      const card = document.createElement("div");
      card.className = `task-card priority-${task.priority}`;
      card.style.animationDelay = `${i * 0.05}s`;
      card.innerHTML = `
        <div class="card-top">
          <span class="card-num">#${String(i + 1).padStart(2, "0")}</span>
          <span class="card-name">${esc(task.name)}</span>
          <div class="card-actions">
            <button class="icon-btn complete" title="Mark done" data-id="${task.id}">✓</button>
            <button class="icon-btn delete" title="Delete" data-id="${task.id}">✕</button>
          </div>
        </div>
        <div class="card-bottom">
          <span class="deadline-pill ${dlClass}">${esc(dlLabel)}</span>
          <span class="priority-badge">${PRIORITY_LABELS[task.priority]}</span>
        </div>`;
      todoList.appendChild(card);
    });
  }

  // DONE column
  const doneList = document.getElementById("done-list");
  doneList.innerHTML = "";
  if (done.length === 0) {
    doneList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-text">No completed tasks yet.<br/>Mark tasks done to see them here.</div>
      </div>`;
  } else {
    done.forEach((task, i) => {
      const dlClass = deadlineClass(task.deadline);
      const dlLabel = deadlineLabel(task.deadline);
      const card = document.createElement("div");
      card.className = `task-card done-card priority-${task.priority}`;
      card.style.animationDelay = `${i * 0.05}s`;
      card.innerHTML = `
        <div class="card-top">
          <span class="card-num">#${String(i + 1).padStart(2, "0")}</span>
          <span class="card-name">${esc(task.name)}</span>
          <div class="card-actions">
            <button class="icon-btn delete" title="Delete" data-id="${task.id}">✕</button>
          </div>
        </div>
        <div class="card-bottom">
          <span class="deadline-pill ${dlClass}">${esc(dlLabel)}</span>
          <span class="status-done-badge">✓ Done</span>
        </div>`;
      doneList.appendChild(card);
    });
  }

  // Wire buttons
  document.querySelectorAll(".icon-btn.complete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      markDone(+btn.dataset.id);
    });
  });
  document.querySelectorAll(".icon-btn.delete").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteTask(+btn.dataset.id);
    });
  });

  saveTasks(tasks);
}

// ── Actions ──────────────────────────────────
function markDone(id) {
  const t = tasks.find((t) => t.id === id);
  if (t) {
    t.done = true;
    render();
  }
}

function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  render();
}

document.getElementById("clear-all-btn").addEventListener("click", () => {
  tasks = tasks.filter((t) => !t.done);
  render();
});

document.getElementById("search-input").addEventListener("input", (e) => {
  searchQuery = e.target.value;
  render();
});

// ── Modal ─────────────────────────────────────
const overlay = document.getElementById("modal-overlay");

function openModal() {
  document.getElementById("input-task").value = "";
  document.getElementById("input-deadline").value = "";
  document.getElementById("input-priority").value = "3";
  overlay.classList.add("active");
  setTimeout(() => document.getElementById("input-task").focus(), 100);
}

function closeModal() {
  overlay.classList.remove("active");
}

document.getElementById("add-btn").addEventListener("click", openModal);
document.getElementById("cancel-btn").addEventListener("click", closeModal);
document.getElementById("cancel-btn2").addEventListener("click", closeModal);
overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closeModal();
});

document.getElementById("save-btn").addEventListener("click", () => {
  const name = document.getElementById("input-task").value.trim();
  if (!name) {
    const inp = document.getElementById("input-task");
    inp.style.borderColor = "var(--clr-overdue)";
    inp.style.boxShadow = "0 0 0 3px rgba(255,71,87,0.2)";
    inp.focus();
    setTimeout(() => {
      inp.style.borderColor = "";
      inp.style.boxShadow = "";
    }, 1200);
    return;
  }
  const deadline = document.getElementById("input-deadline").value;
  const priority = +document.getElementById("input-priority").value;
  tasks.push({ id: nextId++, name, deadline, priority, done: false });
  closeModal();
  render();
});

document.getElementById("input-task").addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("save-btn").click();
  if (e.key === "Escape") closeModal();
});

// ── Keyboard shortcut N to add ────────────────
document.addEventListener("keydown", (e) => {
  if (
    e.key === "n" &&
    !overlay.classList.contains("active") &&
    document.activeElement.tagName !== "INPUT"
  ) {
    openModal();
  }
});

// ── Init ──────────────────────────────────────
render();
