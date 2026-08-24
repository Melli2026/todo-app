(() => {
  "use strict";

  const STORAGE_KEY = "todoapp.tasks.v1";
  const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

  /** @type {{id:string, text:string, completed:boolean, createdAt:string, completedAt:string|null}[]} */
  let tasks = loadTasks();

  // ---------- storage ----------
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function todayKey(d = new Date()) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // ---------- elements ----------
  const el = {
    taskList: document.getElementById("task-list"),
    emptyState: document.getElementById("empty-state"),
    todayDate: document.getElementById("today-date"),
    progressFill: document.getElementById("today-progress-fill"),
    progressLabel: document.getElementById("today-progress-label"),
    fab: document.getElementById("fab"),
    sheetBackdrop: document.getElementById("sheet-backdrop"),
    addSheet: document.getElementById("add-sheet"),
    addForm: document.getElementById("add-form"),
    addInput: document.getElementById("add-input"),
    tabBtns: document.querySelectorAll(".tab-btn"),
    views: document.querySelectorAll(".view"),
    statTotal: document.getElementById("stat-total"),
    statCompleted: document.getElementById("stat-completed"),
    statStreak: document.getElementById("stat-streak"),
    ringFg: document.getElementById("ring-fg"),
    ringPercent: document.getElementById("ring-percent"),
    barChart: document.getElementById("bar-chart"),
  };

  // ---------- date header ----------
  el.todayDate.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  // ---------- checkmark svg ----------
  const CHECK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M5 12.5L9.5 17L19 7" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";

  // ---------- render: task list ----------
  function renderTasks() {
    el.taskList.innerHTML = "";

    const sorted = [...tasks].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return a.createdAt.localeCompare(b.createdAt);
    });

    for (const task of sorted) {
      const li = document.createElement("li");
      li.className = "task-item" + (task.completed ? " completed" : "");
      li.dataset.id = task.id;

      const checkbox = document.createElement("button");
      checkbox.className = "task-checkbox";
      checkbox.setAttribute("aria-label", task.completed ? "Mark incomplete" : "Mark complete");
      checkbox.innerHTML = CHECK_SVG;
      checkbox.addEventListener("click", () => toggleTask(task.id));

      const text = document.createElement("span");
      text.className = "task-text";
      text.textContent = task.text;

      const del = document.createElement("button");
      del.className = "task-delete";
      del.setAttribute("aria-label", "Delete task");
      del.textContent = "✕";
      del.addEventListener("click", () => deleteTask(task.id, li));

      li.append(checkbox, text, del);
      el.taskList.appendChild(li);
    }

    el.emptyState.classList.toggle("show", tasks.length === 0);

    const total = tasks.length;
    const done = tasks.filter((t) => t.completed).length;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    el.progressFill.style.width = pct + "%";
    el.progressLabel.textContent = `${done} of ${total} done`;
  }

  function toggleTask(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    saveTasks();
    renderTasks();
    renderStats();
  }

  function deleteTask(id, liEl) {
    liEl.classList.add("removing");
    setTimeout(() => {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks();
      renderTasks();
      renderStats();
    }, 150);
  }

  function addTask(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    tasks.push({
      id: uid(),
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
    });
    saveTasks();
    renderTasks();
    renderStats();
  }

  // ---------- add sheet ----------
  function openSheet() {
    el.sheetBackdrop.classList.add("show");
    el.addSheet.classList.add("show");
    setTimeout(() => el.addInput.focus(), 200);
  }
  function closeSheet() {
    el.sheetBackdrop.classList.remove("show");
    el.addSheet.classList.remove("show");
    el.addInput.value = "";
    el.addInput.blur();
  }

  el.fab.addEventListener("click", openSheet);
  el.sheetBackdrop.addEventListener("click", closeSheet);
  el.addForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addTask(el.addInput.value);
    closeSheet();
  });

  // ---------- tabs ----------
  el.tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  function switchView(view) {
    el.tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.view === view));
    el.views.forEach((v) => v.classList.toggle("active", v.id === `view-${view}`));
    if (view === "stats") renderStats();
  }

  // ---------- statistics ----------
  function renderStats() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

    el.statTotal.textContent = total;
    el.statCompleted.textContent = completed;
    el.statStreak.textContent = computeStreak();

    el.ringPercent.textContent = pct + "%";
    const offset = RING_CIRCUMFERENCE * (1 - pct / 100);
    el.ringFg.style.strokeDashoffset = String(offset);

    renderBarChart();
  }

  function computeStreak() {
    // count consecutive days (ending today) that have at least one completed task
    const completedDays = new Set(
      tasks.filter((t) => t.completed && t.completedAt).map((t) => todayKey(new Date(t.completedAt)))
    );
    let streak = 0;
    const cursor = new Date();
    while (completedDays.has(todayKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function renderBarChart() {
    el.barChart.innerHTML = "";
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push(d);
    }

    const counts = days.map((d) => {
      const key = todayKey(d);
      return tasks.filter((t) => t.completed && t.completedAt && todayKey(new Date(t.completedAt)) === key).length;
    });
    const max = Math.max(1, ...counts);

    days.forEach((d, i) => {
      const count = counts[i];
      const heightPct = Math.round((count / max) * 100);

      const col = document.createElement("div");
      col.className = "bar-col";

      const countLabel = document.createElement("span");
      countLabel.className = "bar-col-count";
      countLabel.textContent = count > 0 ? String(count) : "";

      const track = document.createElement("div");
      track.className = "bar-col-track";
      const fill = document.createElement("div");
      fill.className = "bar-col-fill" + (count === 0 ? " zero" : "");
      track.appendChild(fill);

      const dayLabel = document.createElement("span");
      dayLabel.className = "bar-col-day";
      const isToday = i === 6;
      dayLabel.textContent = isToday ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);

      col.append(countLabel, track, dayLabel);
      el.barChart.appendChild(col);

      requestAnimationFrame(() => {
        fill.style.height = heightPct + "%";
      });
    });
  }

  // ---------- init ----------
  renderTasks();
  renderStats();
})();
