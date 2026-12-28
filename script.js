
/* =========================================================
   Productive 🌸 — Complete Planner JavaScript
   Local-only storage | Coquette pink aesthetic
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   1. HELPERS & STORAGE
--------------------------------------------------------- */

const $ = id => document.getElementById(id);

const STORAGE_PREFIX = "productive_";

function load(key, fallback = []) {
  try {
    const value = localStorage.getItem(STORAGE_PREFIX + key);
    return value === null ? fallback : JSON.parse(value);
  } catch (error) {
    console.warn("Could not load:", key, error);
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Could not save:", key, error);
    showToast("Couldn't save. Please check your browser storage.");
    return false;
  }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function todayKey() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function formatDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString + "T12:00:00");
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function todayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
}

function getArray(key) {
  const value = load(key, []);
  return Array.isArray(value) ? value : [];
}

function getNumber(key, fallback = 0) {
  const value = Number(load(key, fallback));
  return Number.isFinite(value) ? value : fallback;
}

function showToast(message) {
  let toast = $("productiveToast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "productiveToast";
    toast.setAttribute("role", "status");
    toast.style.cssText = `
      position:fixed;
      left:50%;
      bottom:95px;
      transform:translateX(-50%) translateY(10px);
      z-index:99999;
      max-width:90%;
      padding:12px 20px;
      border-radius:24px;
      background:#8d526b;
      color:white;
      font:500 14px sans-serif;
      text-align:center;
      box-shadow:0 5px 20px #8d526b33;
      opacity:0;
      transition:all .25s ease;
      pointer-events:none;
    `;
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.style.opacity = "1";
  toast.style.transform = "translateX(-50%) translateY(0)";

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(-50%) translateY(10px)";
  }, 2600);
}

function emptyMessage(message) {
  return `<p class="empty-message" style="text-align:center;padding:16px;color:#a47b8c;">${escapeHTML(message)}</p>`;
}

function renderList(containerId, items, removeFunction, emptyText = "Nothing here yet 🌸") {
  const container = $(containerId);
  if (!container) return;

  if (!items.length) {
    container.innerHTML = emptyMessage(emptyText);
    return;
  }

  container.innerHTML = items.map((item, index) => {
    const text = typeof item === "string" ? item : item.text || item.name || "";
    const done = typeof item === "object" && item.done;

    return `
      <div class="planner-list-item ${done ? "completed" : ""}">
        <span>${escapeHTML(text)}</span>
        <button type="button" aria-label="Delete item"
          onclick="${removeFunction}(${index})">×</button>
      </div>
    `;
  }).join("");
}

function addTextItem(key, inputId, containerId, emptyText) {
  const input = $(inputId);
  if (!input || !input.value.trim()) {
    showToast("Write something first, lovely 🌷");
    return;
  }

  const items = getArray(key);
  items.push({
    id: uid(),
    text: input.value.trim(),
    date: todayKey(),
    done: false
  });

  save(key, items);
  input.value = "";
  renderTextItems(key, containerId, emptyText);
  renderHome();
  showToast("Added to your planner ♡");
}

function renderTextItems(key, containerId, emptyText) {
  const items = getArray(key);
  const container = $(containerId);
  if (!container) return;

  if (!items.length) {
    container.innerHTML = emptyMessage(emptyText || "Nothing here yet 🌸");
    return;
  }

  container.innerHTML = items.map((item, index) => `
    <div class="planner-list-item ${item.done ? "completed" : ""}">
      <label style="display:flex;align-items:center;gap:10px;flex:1;">
        <input type="checkbox" ${item.done ? "checked" : ""}
          onchange="toggleTextItem('${key}',${index})">
        <span>${escapeHTML(item.text || item.name || "")}</span>
      </label>
      <button type="button" onclick="deleteTextItem('${key}',${index})"
        aria-label="Delete">×</button>
    </div>
  `).join("");
}

function toggleTextItem(key, index) {
  const items = getArray(key);
  if (!items[index]) return;
  items[index].done = !items[index].done;
  save(key, items);
  renderEverything();
}

function deleteTextItem(key, index) {
  const items = getArray(key);
  items.splice(index, 1);
  save(key, items);
  renderEverything();
  showToast("Removed ♡");
}

/* ---------------------------------------------------------
   2. NAVIGATION
--------------------------------------------------------- */

function switchTab(name, button) {
  const tabs = [
    "home", "calendar", "daily", "goals", "study",
    "deen", "wellness", "week", "budget", "journal",
    "lifestyle", "sync"
  ];

  tabs.forEach(tab => {
    const section = $("tab-" + tab);
    if (section) section.classList.toggle("active", tab === name);
  });

  document.querySelectorAll(".bottom-nav button").forEach(navButton => {
    const onclick = navButton.getAttribute("onclick") || "";
    const isActive = onclick.includes("'" + name + "'");
    navButton.classList.toggle("active", isActive);
    navButton.setAttribute("aria-current", isActive ? "page" : "false");
  });

  if (button) button.classList.add("active");

  save("lastTab", name);

  if (name === "home") renderHome();
  if (name === "calendar") renderCalendar();
  if (name === "goals") renderGoalsCentre();
  if (name === "study") renderStudy();
  if (name === "journal") renderJournal();
  if (name === "lifestyle") renderLifestyle();
  if (name === "deen") renderDeen();
  if (name === "wellness") renderWellness();
  if (name === "week") renderWeek();
  if (name === "budget") renderBudget();
}

/* ---------------------------------------------------------
   3. DAILY PLANNER
--------------------------------------------------------- */

function addGoal() {
  const input = $("goalInput") || $("dailyGoalInput");
  if (!input || !input.value.trim()) {
    showToast("Add a little goal first 🌸");
    return;
  }

  const goals = getArray("goals");
  goals.push({
    id: uid(),
    text: input.value.trim(),
    date: todayKey(),
    done: false
  });

  save("goals", goals);
  input.value = "";
  renderAll();
  renderHome();
  showToast("A little goal added ♡");
}

function toggleGoal(index) {
  const goals = getArray("goals");
  if (!goals[index]) return;

  goals[index].done = !goals[index].done;
  save("goals", goals);
  renderAll();
  renderHome();

  showToast(goals[index].done ? "Well done, lovely! ✨" : "Goal reopened");
}

function deleteGoal(index) {
  const goals = getArray("goals");
  goals.splice(index, 1);
  save("goals", goals);
  renderAll();
  renderHome();
}

function renderGoals() {
  const container = $("goalsList") || $("dailyGoals");
  if (!container) return;

  const goals = getArray("goals");
  if (!goals.length) {
    container.innerHTML = emptyMessage("Your little goals will appear here 🌷");
    return;
  }

  container.innerHTML = goals.map((goal, index) => `
    <div class="planner-list-item ${goal.done ? "completed" : ""}">
      <label style="display:flex;gap:10px;align-items:center;flex:1;">
        <input type="checkbox" ${goal.done ? "checked" : ""}
          onchange="toggleGoal(${index})">
        <span>${escapeHTML(goal.text || goal)}</span>
      </label>
      <button type="button" onclick="deleteGoal(${index})">×</button>
    </div>
  `).join("");
}

function addTimetable() {
  const task = $("ttTask");
  const start = $("ttStart");
  const end = $("ttEnd");

  if (!task || !task.value.trim()) {
    showToast("Add a timetable activity first 🌸");
    return;
  }

  const items = getArray("timetable");
  items.push({
    id: uid(),
    task: task.value.trim(),
    start: start?.value || "",
    end: end?.value || "",
    date: todayKey(),
    done: false
  });

  save("timetable", items);
  task.value = "";
  if (start) start.value = "";
  if (end) end.value = "";

  renderTimetable();
  showToast("Added to your day ♡");
}

function renderTimetable() {
  const container = $("timetableList") || $("dailyTimetable");
  if (!container) return;

  const items = getArray("timetable");
  if (!items.length) {
    container.innerHTML = emptyMessage("Your timetable is waiting for you 🌷");
    return;
  }

  container.innerHTML = items.map((item, index) => `
    <div class="planner-list-item ${item.done ? "completed" : ""}">
      <label style="display:flex;gap:10px;align-items:center;flex:1;">
        <input type="checkbox" ${item.done ? "checked" : ""}
          onchange="toggleTimetable(${index})">
        <span>
          <strong>${escapeHTML(item.task)}</strong>
          <small style="display:block;color:#a47b8c;">
            ${escapeHTML(item.start)} ${item.end ? "– " + escapeHTML(item.end) : ""}
          </small>
        </span>
      </label>
      <button type="button" onclick="deleteTimetable(${index})">×</button>
    </div>
  `).join("");
}

function toggleTimetable(index) {
  const items = getArray("timetable");
  if (!items[index]) return;
  items[index].done = !items[index].done;
  save("timetable", items);
  renderTimetable();
  renderHome();
}

function deleteTimetable(index) {
  const items = getArray("timetable");
  items.splice(index, 1);
  save("timetable", items);
  renderTimetable();
  renderHome();
}

function addMeal() {
  const input = $("mealInput") || $("mealsInput");
  if (!input || !input.value.trim()) {
    showToast("Add a meal idea first 🍓");
    return;
  }

  const meals = getArray("meals");
  meals.push({ id: uid(), text: input.value.trim(), date: todayKey() });
  save("meals", meals);
  input.value = "";
  renderMeals();
}

function renderMeals() {
  renderTextItems("meals", "mealList", "Your meal ideas will appear here 🍓");
}

function addGratitude() {
  const input = $("gratitudeInput");
  if (!input || !input.value.trim()) {
    showToast("Write one little thing you're grateful for ♡");
    return;
  }

  const items = getArray("gratitude");
  items.unshift({
    id: uid(),
    text: input.value.trim(),
    date: todayKey()
  });

  save("gratitude", items);
  input.value = "";
  renderGratitude();
  showToast("A lovely memory saved 🌸");
}

function renderGratitude() {
  renderTextItems("gratitude", "gratitudeList", "Your gratitude notes will live here ♡");
}

function saveMindset() {
  const input = $("mindsetInput");
  if (!input) return;
  save("mindset", input.value);
  showToast("Your affirmation has been saved ✨");
}

function loadMindset() {
  const input = $("mindsetInput");
  if (input) input.value = load("mindset", "");
}

function saveMood(value) {
  const mood = value || $("moodSelect")?.value || $("moodInput")?.value;
  if (!mood) {
    showToast("Choose how you're feeling today 🌷");
    return;
  }

  const history = getArray("mood");
  history.unshift({ mood, date: todayKey() });
  save("mood", history);
  renderMood();
  showToast("Check-in saved. Be gentle with yourself ♡");
}

function renderMood() {
  const container = $("moodHistory");
  if (!container) return;

  const history = getArray("mood");
  container.innerHTML = history.length
    ? history.slice(0, 7).map(item => `
        <div class="planner-list-item">
          <span>${escapeHTML(item.mood)}</span>
          <small>${formatDate(item.date)}</small>
        </div>
      `).join("")
    : emptyMessage("Your mood check-ins will appear here ♡");
}

function addReminder() {
  const input = $("reminderInput");
  if (!input || !input.value.trim()) {
    showToast("Write a reminder first 🌸");
    return;
  }

  const reminders = getArray("reminders");
  reminders.push({
    id: uid(),
    text: input.value.trim(),
    date: todayKey(),
    done: false
  });

  save("reminders", reminders);
  input.value = "";
  renderReminders();
}

function renderReminders() {
  renderTextItems("reminders", "reminderList", "No reminders yet 🌷");
}

function shareWin() {
  const input = $("winInput");
  if (!input || !input.value.trim()) {
    showToast("Write down your little win first ✨");
    return;
  }

  const wins = getArray("wins");
  wins.unshift({ text: input.value.trim(), date: todayKey() });
  save("wins", wins);
  input.value = "";
  showToast("Your win has been saved. Celebrate it! 🎀");
}

/* ---------------------------------------------------------
   4. WATER TRACKER
--------------------------------------------------------- */

function changeWater(amount) {
  const current = getNumber("water", 0);
  const next = Math.max(0, current + amount);
  save("water", next);
  renderWater();
}

function addWater() {
  changeWater(1);
}

function removeWater() {
  changeWater(-1);
}

function setWaterGoal() {
  const input = $("waterGoalInput");
  const value = Number(input?.value);
  if (!Number.isFinite(value) || value < 1) {
    showToast("Enter a water goal greater than zero 💧");
    return;
  }

  save("waterGoal", value);
  renderWater();
  showToast("Water goal updated 💗");
}

function renderWater() {
  const count = getNumber("water", 0);
  const goal = getNumber("waterGoal", 8);
  const countEl = $("waterCount");
  const progress = $("waterProgress");

  if (countEl) countEl.textContent = count;
  if (progress) progress.style.width = Math.min(100, count / goal * 100) + "%";

  const goalEl = $("waterGoal");
  if (goalEl) goalEl.textContent = goal;
}

/* ---------------------------------------------------------
   5. POMODORO TIMER
--------------------------------------------------------- */

let pomodoroSeconds = 25 * 60;
let pomodoroInterval = null;
let pomodoroRunning = false;

function updatePomodoroDisplay() {
  const minutes = Math.floor(pomodoroSeconds / 60);
  const seconds = pomodoroSeconds % 60;
  const display = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const element = $("pomodoroTimer") || $("timerDisplay");
  if (element) element.textContent = display;
}

function startPomodoro() {
  if (pomodoroRunning) return;
  pomodoroRunning = true;

  pomodoroInterval = setInterval(() => {
    pomodoroSeconds--;
    updatePomodoroDisplay();

    if (pomodoroSeconds <= 0) {
      clearInterval(pomodoroInterval);
      pomodoroRunning = false;
      pomodoroSeconds = 0;
      updatePomodoroDisplay();
      showToast("Focus session complete! Take a little break 🌸");
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("Productive 🌸", { body: "Your focus session is complete!" });
      }
    }
  }, 1000);
}

function pausePomodoro() {
  clearInterval(pomodoroInterval);
  pomodoroRunning = false;
}

function resetPomodoro() {
  pausePomodoro();
  const minutes = Number($("pomodoroMinutes")?.value || 25);
  pomodoroSeconds = Math.max(1, minutes) * 60;
  updatePomodoroDisplay();
}

function setPomodoro(minutes) {
  pausePomodoro();
  pomodoroSeconds = Math.max(1, Number(minutes) || 25) * 60;
  updatePomodoroDisplay();
}

/* ---------------------------------------------------------
   6. HOME DASHBOARD
--------------------------------------------------------- */

function renderHome() {
  const goals = getArray("goals");
  const todayGoals = goals.filter(goal => !goal.date || goal.date === todayKey());
  const completed = todayGoals.filter(goal => goal.done).length;
  const total = todayGoals.length;
  const percentage = total ? Math.round(completed / total * 100) : 0;

  const progressText = $("homeProgress");
  if (progressText) progressText.textContent = percentage + "%";

  const progressBar = $("homeProgressBar");
  if (progressBar) progressBar.style.width = percentage + "%";

  const dateElement = $("todayDate");
  if (dateElement) dateElement.textContent = todayLabel();

  const affirmation = $("dailyAffirmation");
  if (affirmation) {
    const affirmations = [
      "You are allowed to grow at your own pace. 🌷",
      "Little steps still move you forward. ♡",
      "You deserve a life that feels as lovely as it looks.",
      "You don't have to do everything today.",
      "Give yourself the same kindness you give others.",
      "Your best is enough, even on quieter days.",
      "One thing at a time, lovely. You've got this."
    ];

    const dayIndex = Math.floor(Date.now() / 86400000) % affirmations.length;
    affirmation.textContent = affirmations[dayIndex];
  }

  const taskContainer = $("homeTasks");
  if (taskContainer) {
    const remaining = todayGoals.filter(goal => !goal.done);
    taskContainer.innerHTML = remaining.length
      ? remaining.slice(0, 5).map(goal => `
          <div class="planner-list-item">
            <span>${escapeHTML(goal.text)}</span>
          </div>
        `).join("")
      : emptyMessage("Your little task list is clear. Enjoy the breathing space ♡");
  }

  const upcoming = $("homeUpcoming");
  if (upcoming) {
    const events = getArray("calendarEvents")
      .filter(event => event.date && event.date >= todayKey())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);

    upcoming.innerHTML = events.length
      ? events.map(event => `
          <div class="planner-list-item">
            <span>${escapeHTML(event.title)}</span>
            <small>${formatDate(event.date)}</small>
          </div>
        `).join("")
      : emptyMessage("No upcoming dates. Add something lovely to look forward to ♡");
  }
}

/* ---------------------------------------------------------
   7. CALENDAR & IMPORTANT DATES
--------------------------------------------------------- */

let calendarMonth = new Date().getMonth();
let calendarYear = new Date().getFullYear();

function changeCalendarMonth(direction) {
  calendarMonth += direction;

  if (calendarMonth > 11) {
    calendarMonth = 0;
    calendarYear++;
  } else if (calendarMonth < 0) {
    calendarMonth = 11;
    calendarYear--;
  }

  renderCalendar();
}

function addCalendarEvent() {
  const titleInput = $("eventTitle") || $("calendarEventTitle");
  const dateInput = $("eventDate") || $("calendarEventDate");

  if (!titleInput?.value.trim() || !dateInput?.value) {
    showToast("Add an event name and date 📅");
    return;
  }

  const events = getArray("calendarEvents");
  events.push({
    id: uid(),
    title: titleInput.value.trim(),
    date: dateInput.value,
    type: $("eventType")?.value || "Personal"
  });

  save("calendarEvents", events);
  titleInput.value = "";
  dateInput.value = "";
  renderCalendar();
  renderHome();
  showToast("Important date saved ♡");
}

function deleteCalendarEvent(index) {
  const events = getArray("calendarEvents");
  events.splice(index, 1);
  save("calendarEvents", events);
  renderCalendar();
  renderHome();
}

function renderCalendar() {
  const calendar = $("calendarApp");
  const eventList = $("calendarEvents");

  if (calendar) {
    const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const events = getArray("calendarEvents");

    const monthTitle = new Date(calendarYear, calendarMonth).toLocaleDateString(undefined, {
      month: "long",
      year: "numeric"
    });

    calendar.innerHTML = `
      <div class="calendar-heading" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <button type="button" onclick="changeCalendarMonth(-1)">‹</button>
        <strong>${monthTitle}</strong>
        <button type="button" onclick="changeCalendarMonth(1)">›</button>
      </div>
      <div class="calendar-grid" style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;text-align:center;">
        ${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(day => `<small>${day}</small>`).join("")}
        ${Array.from({ length: firstDay }, () => `<span></span>`).join("")}
        ${Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const date = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const hasEvent = events.some(event => event.date === date);
          const isToday = date === todayKey();

          return `
            <button type="button"
              onclick="selectCalendarDate('${date}')"
              style="min-height:38px;border-radius:12px;${isToday ? "background:#f2c6d8;font-weight:bold;" : ""}${hasEvent ? "border:2px solid #d99bb6;" : ""}">
              ${day}${hasEvent ? " ♡" : ""}
            </button>
          `;
        }).join("")}
      </div>
    `;
  }

  if (eventList) {
    const events = getArray("calendarEvents").sort((a, b) => a.date.localeCompare(b.date));

    eventList.innerHTML = events.length
      ? events.map((event, index) => `
          <div class="planner-list-item">
            <span>
              <strong>${escapeHTML(event.title)}</strong>
              <small style="display:block;color:#a47b8c;">
                ${formatDate(event.date)} · ${escapeHTML(event.type || "Personal")}
              </small>
            </span>
            <button type="button" onclick="deleteCalendarEvent(${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("No important dates saved yet 🌸");
  }
}

function selectCalendarDate(date) {
  const input = $("eventDate") || $("calendarEventDate");
  if (input) input.value = date;
  showToast("Date selected: " + formatDate(date));
}

/* ---------------------------------------------------------
   8. GOALS CENTRE & ACHIEVEMENTS
--------------------------------------------------------- */

function addBigGoal() {
  const input = $("bigGoalInput") || $("goalCentreInput");
  if (!input?.value.trim()) {
    showToast("Give your goal a name first 🌷");
    return;
  }

  const goals = getArray("bigGoals");
  goals.push({
    id: uid(),
    text: input.value.trim(),
    progress: 0,
    created: todayKey()
  });

  save("bigGoals", goals);
  input.value = "";
  renderGoalsCentre();
  showToast("A new dream added to your goals ♡");
}

function updateBigGoal(index, value) {
  const goals = getArray("bigGoals");
  if (!goals[index]) return;

  goals[index].progress = Math.min(100, Math.max(0, Number(value) || 0));
  save("bigGoals", goals);
  renderGoalsCentre();
}

function deleteBigGoal(index) {
  const goals = getArray("bigGoals");
  goals.splice(index, 1);
  save("bigGoals", goals);
  renderGoalsCentre();
}

function renderGoalsCentre() {
  const container = $("goalsCentre");
  if (container) {
    const goals = getArray("bigGoals");

    container.innerHTML = goals.length
      ? goals.map((goal, index) => `
          <div class="mini-card" style="margin:10px 0;">
            <div style="display:flex;justify-content:space-between;gap:10px;">
              <strong>${escapeHTML(goal.text)}</strong>
              <button type="button" onclick="deleteBigGoal(${index})">×</button>
            </div>
            <p>${goal.progress}% complete</p>
            <input type="range" min="0" max="100" value="${goal.progress}"
              aria-label="Goal progress"
              oninput="updateBigGoal(${index},this.value)">
            <div style="height:8px;border-radius:10px;background:#f4e1e9;overflow:hidden;">
              <div style="height:100%;width:${goal.progress}%;background:#d99bb6;border-radius:10px;"></div>
            </div>
          </div>
        `).join("")
      : emptyMessage("Your bigger dreams belong here ✨");
  }

  const achievements = $("goalAchievements");
  if (achievements) {
    const completed = getArray("goals").filter(goal => goal.done).length;
    const bigGoals = getArray("bigGoals").filter(goal => goal.progress === 100).length;

    achievements.innerHTML = `
      <div class="mini-card">🌸 Daily tasks completed: <strong>${completed}</strong></div>
      <div class="mini-card">🎀 Big goals completed: <strong>${bigGoals}</strong></div>
      <div class="mini-card">✨ Keep showing up for yourself.</div>
    `;
  }
}

/* ---------------------------------------------------------
   9. STUDY CENTRE
--------------------------------------------------------- */

function addSubject() {
  const input = $("subjectInput");
  if (!input?.value.trim()) {
    showToast("Enter a subject name 📚");
    return;
  }

  const subjects = getArray("studySubjects");
  subjects.push({ id: uid(), name: input.value.trim() });
  save("studySubjects", subjects);
  input.value = "";
  renderStudy();
}

function deleteSubject(index) {
  const subjects = getArray("studySubjects");
  subjects.splice(index, 1);
  save("studySubjects", subjects);
  renderStudy();
}

function addStudySession() {
  const title = $("studySessionInput");
  const date = $("studySessionDate");

  if (!title?.value.trim()) {
    showToast("Add a study session first 📖");
    return;
  }

  const sessions = getArray("studySessions");
  sessions.push({
    id: uid(),
    title: title.value.trim(),
    date: date?.value || todayKey(),
    done: false
  });

  save("studySessions", sessions);
  title.value = "";
  if (date) date.value = "";
  renderStudy();
}

function toggleStudySession(index) {
  const sessions = getArray("studySessions");
  if (!sessions[index]) return;
  sessions[index].done = !sessions[index].done;
  save("studySessions", sessions);
  renderStudy();
}

function deleteStudySession(index) {
  const sessions = getArray("studySessions");
  sessions.splice(index, 1);
  save("studySessions", sessions);
  renderStudy();
}

function addFlashcard() {
  const question = $("flashcardQuestion");
  const answer = $("flashcardAnswer");

  if (!question?.value.trim() || !answer?.value.trim()) {
    showToast("Add both a question and an answer 💗");
    return;
  }

  const cards = getArray("flashcards");
  cards.push({
    id: uid(),
    question: question.value.trim(),
    answer: answer.value.trim()
  });

  save("flashcards", cards);
  question.value = "";
  answer.value = "";
  renderStudy();
  showToast("Flashcard saved 📚");
}

function deleteFlashcard(index) {
  const cards = getArray("flashcards");
  cards.splice(index, 1);
  save("flashcards", cards);
  renderStudy();
}

function addExam() {
  const title = $("examTitle");
  const date = $("examDate");

  if (!title?.value.trim() || !date?.value) {
    showToast("Add an exam name and date 📅");
    return;
  }

  const exams = getArray("studyExams");
  exams.push({ id: uid(), title: title.value.trim(), date: date.value });
  save("studyExams", exams);
  title.value = "";
  date.value = "";
  renderStudy();
}

function deleteExam(index) {
  const exams = getArray("studyExams");
  exams.splice(index, 1);
  save("studyExams", exams);
  renderStudy();
}

function renderStudy() {
  const subjects = $("studySubjects");
  if (subjects) {
    const items = getArray("studySubjects");
    subjects.innerHTML = items.length
      ? items.map((item, index) => `
          <div class="planner-list-item">
            <span>📚 ${escapeHTML(item.name)}</span>
            <button type="button" onclick="deleteSubject(${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("Add your subjects here 🌸");
  }

  const sessions = $("studySessions");
  if (sessions) {
    const items = getArray("studySessions");
    sessions.innerHTML = items.length
      ? items.map((item, index) => `
          <div class="planner-list-item ${item.done ? "completed" : ""}">
            <label style="display:flex;gap:10px;align-items:center;flex:1;">
              <input type="checkbox" ${item.done ? "checked" : ""}
                onchange="toggleStudySession(${index})">
              <span>${escapeHTML(item.title)}<small style="display:block;">${formatDate(item.date)}</small></span>
            </label>
            <button type="button" onclick="deleteStudySession(${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("Your study sessions will appear here 📖");
  }

  const flashcards = $("studyFlashcards");
  if (flashcards) {
    const items = getArray("flashcards");
    flashcards.innerHTML = items.length
      ? items.map((item, index) => `
          <details class="mini-card" style="margin:8px 0;">
            <summary>${escapeHTML(item.question)}</summary>
            <p>${escapeHTML(item.answer)}</p>
            <button type="button" onclick="deleteFlashcard(${index})">Delete card</button>
          </details>
        `).join("")
      : emptyMessage("Create your first revision flashcard ✨");
  }

  const exams = $("studyExams");
  if (exams) {
    const items = getArray("studyExams").sort((a, b) => a.date.localeCompare(b.date));
    exams.innerHTML = items.length
      ? items.map((item, index) => {
          const days = Math.ceil((new Date(item.date + "T12:00:00") - new Date(todayKey() + "T12:00:00")) / 86400000);
          return `
            <div class="planner-list-item">
              <span>
                <strong>${escapeHTML(item.title)}</strong>
                <small style="display:block;">${formatDate(item.date)} · ${days < 0 ? "Date passed" : days === 0 ? "Today!" : days + " days to go"}</small>
              </span>
              <button type="button" onclick="deleteExam(${index})">×</button>
            </div>
          `;
        }).join("")
      : emptyMessage("Your exam countdowns will appear here 🎀");
  }
}

/* ---------------------------------------------------------
   10. DEEN — SALAH, QURAN, DHIKR & MORE
--------------------------------------------------------- */

function deenLoad(key, fallback = []) {
  return load("deen_" + key, fallback);
}

function deenSave(key, value) {
  return save("deen_" + key, value);
}

const salahNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function toggleSalah(name, checked) {
  const record = deenLoad("salah_" + todayKey(), {});
  record[name] = checked;
  deenSave("salah_" + todayKey(), record);
  renderSalah();
}

function renderSalah() {
  const container = $("salahList");
  if (!container) return;

  const record = deenLoad("salah_" + todayKey(), {});

  container.innerHTML = salahNames.map(name => `
    <label class="planner-list-item" style="display:flex;align-items:center;gap:10px;">
      <input type="checkbox" ${record[name] ? "checked" : ""}
        onchange="toggleSalah('${name}',this.checked)">
      <span>${name}</span>
      <span style="margin-left:auto;">${record[name] ? "♡" : ""}</span>
    </label>
  `).join("");
}

function addSadaqah() {
  const input = $("sadaqahInput");
  if (!input?.value.trim()) {
    showToast("Add your sadaqah note 🌙");
    return;
  }

  const items = deenLoad("sadaqah", []);
  items.unshift({ text: input.value.trim(), date: todayKey() });
  deenSave("sadaqah", items);
  input.value = "";
  renderDeen();
  showToast("May it be accepted ♡");
}

function addTahajjud() {
  const items = deenLoad("tahajjud", []);
  items.unshift({ date: todayKey(), done: true });
  deenSave("tahajjud", items);
  renderDeen();
  showToast("May your night prayer be accepted 🌙");
}

function addDua() {
  const input = $("duaInput");
  if (!input?.value.trim()) {
    showToast("Write your dua first ♡");
    return;
  }

  const items = deenLoad("duas", []);
  items.unshift({ id: uid(), text: input.value.trim(), date: todayKey() });
  deenSave("duas", items);
  input.value = "";
  renderDeen();
}

function addDeenGoal() {
  const input = $("deenGoalInput");
  if (!input?.value.trim()) {
    showToast("Add a Deen goal 🌙");
    return;
  }

  const items = deenLoad("goals", []);
  items.push({ id: uid(), text: input.value.trim(), done: false });
  deenSave("goals", items);
  input.value = "";
  renderDeen();
}

function toggleDeenGoal(index) {
  const items = deenLoad("goals", []);
  if (!items[index]) return;
  items[index].done = !items[index].done;
  deenSave("goals", items);
  renderDeen();
}

function addQuranProgress() {
  const input = $("quranInput");
  const amount = Number(input?.value);

  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter the number of pages read 📖");
    return;
  }

  const total = Number(deenLoad("quranPages", 0)) + amount;
  deenSave("quranPages", total);
  if (input) input.value = "";

  const display = $("quranProgress");
  if (display) display.textContent = total + " pages read";

  showToast("May the Quran bring you peace ♡");
}

function addFast() {
  const input = $("fastNote");
  const items = deenLoad("fasting", []);
  items.unshift({
    date: todayKey(),
    note: input?.value.trim() || "Fast completed"
  });
  deenSave("fasting", items);
  if (input) input.value = "";
  renderDeen();
  showToast("May your fast be accepted 🌙");
}

function addHadith() {
  const quote = $("hadithInput");
  const source = $("hadithSource");
  if (!quote?.value.trim()) {
    showToast("Add the Hadith text first");
    return;
  }

  const items = deenLoad("hadithNotes", []);
  items.unshift({
    text: quote.value.trim(),
    source: source?.value.trim() || "",
    date: todayKey()
  });

  deenSave("hadithNotes", items);
  quote.value = "";
  if (source) source.value = "";
  renderDeen();
}

function renderDeen() {
  renderSalah();

  const listMappings = [
    ["sadaqah", "sadaqahList", "No sadaqah notes yet ♡"],
    ["duas", "duaList", "Your personal duas will appear here 🌙"],
    ["goals", "deenGoalsList", "Add a gentle Deen goal 🌸"],
    ["fasting", "fastingList", "Your fasting notes will appear here 🌙"],
    ["hadithNotes", "hadithList", "Your saved Hadith notes will appear here 📖"]
  ];

  listMappings.forEach(([key, id, empty]) => {
    const container = $(id);
    if (!container) return;

    const items = deenLoad(key, []);
    container.innerHTML = items.length
      ? items.map((item, index) => `
          <div class="planner-list-item">
            ${key === "goals"
              ? `<label style="display:flex;align-items:center;gap:10px;flex:1;"><input type="checkbox" ${item.done ? "checked" : ""} onchange="toggleDeenGoal(${index})"><span>${escapeHTML(item.text)}</span></label>`
              : `<span>${escapeHTML(item.text || item.note || "")}${item.source ? `<small style="display:block;">${escapeHTML(item.source)}</small>` : ""}<small style="display:block;color:#a47b8c;">${formatDate(item.date)}</small></span>`
            }
          </div>
        `).join("")
      : emptyMessage(empty);
  });

  const quran = $("quranProgress");
  if (quran) quran.textContent = Number(deenLoad("quranPages", 0)) + " pages read";

  renderDhikr();
}

/* ---------------------------------------------------------
   11. CUTE DIGITAL TASBIH COUNTER
   Keeps existing dhikrPhrase and dhikrCount values.
--------------------------------------------------------- */

function currentDhikrPhrase() {
  return deenLoad("dhikrPhrase", "SubhanAllah");
}

function currentDhikrCount() {
  return Math.max(0, Number(deenLoad("dhikrCount", 0)) || 0);
}

function currentDhikrTarget() {
  return Math.max(1, Number(deenLoad("dhikrTarget", 33)) || 33);
}

function changeDhikrPhrase(value) {
  if (value === "custom") {
    const customInput = $("customDhikr");
    if (customInput) {
      customInput.hidden = false;
      customInput.style.display = "block";
      customInput.focus();
    }
    deenSave("dhikrPhrase", "custom");
    return;
  }

  deenSave("dhikrPhrase", value);
  deenSave("dhikrCount", 0);
  deenSave("dhikrHistory", []);
  renderDhikr();
  showToast("A fresh tasbih session 🌸");
}

function saveCustomDhikr() {
  const input = $("customDhikr");
  if (!input?.value.trim()) {
    showToast("Write your Dhikr phrase first ♡");
    return;
  }

  deenSave("customDhikrPhrase", input.value.trim());
  deenSave("dhikrPhrase", "custom");
  deenSave("dhikrCount", 0);
  deenSave("dhikrHistory", []);
  renderDhikr();
  showToast("Your personal Dhikr is ready 🌙");
}

function setDhikrTarget(value) {
  const target = Math.max(1, Number(value) || 33);
  deenSave("dhikrTarget", target);
  renderDhikr();
}

function incrementDhikr() {
  const count = currentDhikrCount() + 1;
  const target = currentDhikrTarget();

  deenSave("dhikrCount", count);

  const history = deenLoad("dhikrHistory", []);
  history.push({ count, date: todayKey() });
  deenSave("dhikrHistory", history.slice(-500));

  renderDhikr();

  if (count === target) {
    showToast("Alhamdulillah! You reached your target 🤍");
    celebrateDhikr();
  } else if (count > target && (count - target) % target === 0) {
    showToast("Another beautiful round completed ✨");
  }
}

function tapDhikr() {
  incrementDhikr();
}

function undoDhikr() {
  const count = currentDhikrCount();
  if (count <= 0) return;

  deenSave("dhikrCount", count - 1);

  const history = deenLoad("dhikrHistory", []);
  history.pop();
  deenSave("dhikrHistory", history);

  renderDhikr();
  showToast("Last count undone ♡");
}

function resetDhikr() {
  deenSave("dhikrCount", 0);
  deenSave("dhikrHistory", []);
  renderDhikr();
  showToast("A fresh start 🌸");
}

function celebrateDhikr() {
  const ring = $("dhikrRing");
  if (!ring) return;

  ring.classList.remove("tasbih-celebrate");
  void ring.offsetWidth;
  ring.classList.add("tasbih-celebrate");

  setTimeout(() => ring.classList.remove("tasbih-celebrate"), 1200);
}

function renderDhikr() {
  const count = currentDhikrCount();
  const target = currentDhikrTarget();
  const phrase = currentDhikrPhrase();
  const customPhrase = deenLoad("customDhikrPhrase", "");
  const displayPhrase = phrase === "custom" ? customPhrase || "My Dhikr" : phrase;

  const countElement = $("dhikrCount");
  if (countElement) countElement.textContent = count;

  const phraseSelect = $("dhikrPhrase");
  if (phraseSelect && phraseSelect.value !== phrase) {
    phraseSelect.value = phrase;
  }

  const customInput = $("customDhikr");
  if (customInput && phrase === "custom") {
    customInput.hidden = false;
    customInput.style.display = "block";
    customInput.value = customPhrase;
  }

  const targetSelect = $("dhikrTarget");
  if (targetSelect) targetSelect.value = String(target);

  const progress = Math.min(100, count / target * 100);
  const progressBar = $("dhikrProgress");
  if (progressBar) {
    if (progressBar.tagName === "SVG") {
      progressBar.style.setProperty("--progress", progress + "%");
    } else {
      progressBar.style.width = progress + "%";
    }
  }

  const ring = $("dhikrRing");
  if (ring) {
    ring.style.setProperty("--dhikr-progress", progress + "%");
    ring.style.background = `conic-gradient(#d99bb6 ${progress * 3.6}deg, #f5e4eb 0deg)`;
  }

  const phraseDisplay = $("dhikrPhraseDisplay");
  if (phraseDisplay) phraseDisplay.textContent = displayPhrase;

  const message = $("dhikrMessage");
  if (message) {
    message.textContent = count >= target
      ? "Beautifully done. May it be accepted 🤍"
      : `${Math.max(0, target - count)} more to reach your target ♡`;
  }
}

/* ---------------------------------------------------------
   12. WELLNESS
--------------------------------------------------------- */

function addWorkout() {
  const input = $("workoutInput");
  if (!input?.value.trim()) {
    showToast("Add a workout first 🌸");
    return;
  }

  const items = getArray("wellness_workouts");
  items.unshift({ text: input.value.trim(), date: todayKey() });
  save("wellness_workouts", items);
  input.value = "";
  renderWellness();
}

function saveCheckin() {
  const mood = $("checkinMood")?.value || $("wellnessMood")?.value || "Feeling good";
  const note = $("checkinNote")?.value || "";

  const items = getArray("wellness_checkins");
  items.unshift({ mood, note, date: todayKey() });
  save("wellness_checkins", items);

  if ($("checkinNote")) $("checkinNote").value = "";
  renderWellness();
  showToast("Your check-in is saved ♡");
}

function addHabit() {
  const input = $("habitInput");
  if (!input?.value.trim()) {
    showToast("Give your habit a name 🌷");
    return;
  }

  const items = getArray("wellness_habits");
  items.push({ id: uid(), text: input.value.trim(), done: false, date: todayKey() });
  save("wellness_habits", items);
  input.value = "";
  renderWellness();
}

function toggleHabit(index) {
  const items = getArray("wellness_habits");
  if (!items[index]) return;
  items[index].done = !items[index].done;
  items[index].date = todayKey();
  save("wellness_habits", items);
  renderWellness();
}

function addSkinStep() {
  const input = $("skinInput");
  if (!input?.value.trim()) {
    showToast("Add a skincare step 🧴");
    return;
  }

  const items = getArray("wellness_skincare");
  items.push({ id: uid(), text: input.value.trim(), done: false });
  save("wellness_skincare", items);
  input.value = "";
  renderWellness();
}

function toggleSkinStep(index) {
  const items = getArray("wellness_skincare");
  if (!items[index]) return;
  items[index].done = !items[index].done;
  save("wellness_skincare", items);
  renderWellness();
}

function saveHealth() {
  const input = $("healthInput");
  if (!input?.value.trim()) {
    showToast("Write your health note first ♡");
    return;
  }

  const items = getArray("wellness_health");
  items.unshift({ text: input.value.trim(), date: todayKey() });
  save("wellness_health", items);
  input.value = "";
  renderWellness();
  showToast("Private note saved on this device ♡");
}

function savePeriodDate() {
  const input = $("periodDate");
  if (!input?.value) {
    showToast("Choose a date first 🌸");
    return;
  }

  save("wellness_periodStart", input.value);
  renderWellness();
  showToast("Date saved privately on this device ♡");
}

function renderWellness() {
  const mappings = [
    ["wellness_workouts", "workoutList", "No workouts added yet 🌸"],
    ["wellness_checkins", "checkinHistory", "Your check-ins will appear here ♡"],
    ["wellness_habits", "habitList", "Add a gentle daily habit 🌷"],
    ["wellness_skincare", "skincareList", "Your skincare routine will appear here 🧴"],
    ["wellness_health", "healthNotes", "Your private notes will appear here ♡"]
  ];

  mappings.forEach(([key, id, empty]) => {
    const container = $(id);
    if (!container) return;

    const items = getArray(key);
    container.innerHTML = items.length
      ? items.map((item, index) => {
          const isCheckable = key === "wellness_habits" || key === "wellness_skincare";
          const text = item.text || item.note || item.mood || "";

          return `
            <div class="planner-list-item ${item.done ? "completed" : ""}">
              ${isCheckable
                ? `<label style="display:flex;gap:10px;align-items:center;flex:1;"><input type="checkbox" ${item.done ? "checked" : ""} onchange="${key === "wellness_habits" ? "toggleHabit" : "toggleSkinStep"}(${index})"><span>${escapeHTML(text)}</span></label>`
                : `<span>${escapeHTML(text)}${item.date ? `<small style="display:block;color:#a47b8c;">${formatDate(item.date)}</small>` : ""}</span>`
              }
            </div>
          `;
        }).join("")
      : emptyMessage(empty);
  });

  const periodInput = $("periodDate");
  if (periodInput) periodInput.value = load("wellness_periodStart", "");
}

/* ---------------------------------------------------------
   13. WEEKLY PLANNER
--------------------------------------------------------- */

function addWeekTask(day) {
  const input = $("weekTask_" + day) || $("weekTaskInput");
  if (!input?.value.trim()) {
    showToast("Write a task first 🌸");
    return;
  }

  const slots = load("week_slots", {});
  if (!slots[day]) slots[day] = [];

  slots[day].push({
    id: uid(),
    text: input.value.trim(),
    done: false
  });

  save("week_slots", slots);
  input.value = "";
  renderWeek();
}

function toggleWeekTask(day, index) {
  const slots = load("week_slots", {});
  if (!slots[day]?.[index]) return;
  slots[day][index].done = !slots[day][index].done;
  save("week_slots", slots);
  renderWeek();
}

function deleteWeekTask(day, index) {
  const slots = load("week_slots", {});
  if (!slots[day]) return;
  slots[day].splice(index, 1);
  save("week_slots", slots);
  renderWeek();
}

function renderWeek() {
  const slots = load("week_slots", {});
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  days.forEach(day => {
    const container = $("week_" + day) || $("week" + day);
    if (!container) return;

    const items = slots[day] || [];
    container.innerHTML = items.length
      ? items.map((item, index) => `
          <div class="planner-list-item ${item.done ? "completed" : ""}">
            <label style="display:flex;gap:8px;align-items:center;flex:1;">
              <input type="checkbox" ${item.done ? "checked" : ""}
                onchange="toggleWeekTask('${day}',${index})">
              <span>${escapeHTML(item.text)}</span>
            </label>
            <button type="button" onclick="deleteWeekTask('${day}',${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("A little space for " + day.toLowerCase());
  });
}

/* ---------------------------------------------------------
   14. FINANCE & BUDGET
--------------------------------------------------------- */

function addTransaction() {
  const label = $("txLabel") || $("txName");
  const amount = $("txAmount");
  const type = $("txType");

  if (!label?.value.trim() || !amount?.value || Number(amount.value) <= 0) {
    showToast("Enter a description and a valid amount 💗");
    return;
  }

  const transactions = getArray("transactions");
  transactions.unshift({
    id: uid(),
    label: label.value.trim(),
    amount: Number(amount.value),
    type: type?.value || "expense",
    date: $("txDate")?.value || todayKey()
  });

  save("transactions", transactions);
  label.value = "";
  amount.value = "";
  if ($("txDate")) $("txDate").value = "";

  closeTransactionModal();
  renderBudget();
  showToast("Transaction saved ♡");
}

function deleteTransaction(index) {
  const items = getArray("transactions");
  items.splice(index, 1);
  save("transactions", items);
  renderBudget();
}

function openTransactionModal() {
  const modal = $("txModal");
  if (modal) {
    modal.hidden = false;
    modal.style.display = "flex";
  }
}

function closeTransactionModal() {
  const modal = $("txModal");
  if (modal) {
    modal.hidden = true;
    modal.style.display = "none";
  }
}

function saveMonthlyBudget() {
  const input = $("monthlyBudgetInput") || $("budgetInput");
  const amount = Number(input?.value);

  if (!Number.isFinite(amount) || amount < 0) {
    showToast("Enter a valid budget amount 💗");
    return;
  }

  save("monthlyBudget", amount);
  renderBudget();
  showToast("Monthly budget saved ♡");
}

function addSavingsGoal() {
  const name = $("savingsName");
  const amount = $("savingsAmount");

  if (!name?.value.trim() || Number(amount?.value) <= 0) {
    showToast("Add a savings goal and target amount 🎀");
    return;
  }

  const items = getArray("savingsGoals");
  items.push({
    id: uid(),
    name: name.value.trim(),
    target: Number(amount.value),
    saved: 0
  });

  save("savingsGoals", items);
  name.value = "";
  amount.value = "";
  renderBudget();
}

function updateSavings(index) {
  const input = $("savingsAdd_" + index);
  const amount = Number(input?.value);

  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter an amount to add");
    return;
  }

  const items = getArray("savingsGoals");
  if (!items[index]) return;

  items[index].saved = Math.max(0, Number(items[index].saved) + amount);
  save("savingsGoals", items);
  renderBudget();
  showToast("Every little bit adds up ✨");
}

function deleteSavingsGoal(index) {
  const items = getArray("savingsGoals");
  items.splice(index, 1);
  save("savingsGoals", items);
  renderBudget();
}

function addBill() {
  const name = $("billName");
  const amount = $("billAmount");
  const date = $("billDate");

  if (!name?.value.trim() || Number(amount?.value) <= 0) {
    showToast("Add a bill name and amount");
    return;
  }

  const bills = getArray("financeBills");
  bills.push({
    id: uid(),
    name: name.value.trim(),
    amount: Number(amount.value),
    date: date?.value || todayKey(),
    paid: false
  });

  save("financeBills", bills);
  name.value = "";
  amount.value = "";
  if (date) date.value = "";
  renderBudget();
}

function toggleBill(index) {
  const bills = getArray("financeBills");
  if (!bills[index]) return;
  bills[index].paid = !bills[index].paid;
  save("financeBills", bills);
  renderBudget();
}

function deleteBill(index) {
  const bills = getArray("financeBills");
  bills.splice(index, 1);
  save("financeBills", bills);
  renderBudget();
}

function importBankCSV(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    const lines = String(reader.result).split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      showToast("This CSV file looks empty.");
      return;
    }

    const transactions = getArray("transactions");

    lines.slice(1).forEach(line => {
      const columns = line.split(",").map(value => value.trim().replace(/^"|"$/g, ""));
      if (columns.length < 2) return;

      const label = columns[0];
      const amount = Number(columns[1].replace(/[£$,]/g, ""));
      if (!label || !Number.isFinite(amount)) return;

      transactions.push({
        id: uid(),
        label,
        amount: Math.abs(amount),
        type: amount < 0 ? "expense" : "income",
        date: columns[2] || todayKey()
      });
    });

    save("transactions", transactions);
    renderBudget();
    showToast("CSV import complete ♡");
    event.target.value = "";
  };

  reader.onerror = () => showToast("Couldn't read that CSV file.");
  reader.readAsText(file);
}

function renderBudget() {
  const transactions = getArray("transactions");
  const budget = getNumber("monthlyBudget", 0);

  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const expenses = transactions
    .filter(item => item.type !== "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const currency = load("currencySymbol", "£");
  const formatMoney = amount => currency + Number(amount).toFixed(2);

  if ($("budgetIncome")) $("budgetIncome").textContent = formatMoney(income);
  if ($("budgetExpenses")) $("budgetExpenses").textContent = formatMoney(expenses);
  if ($("budgetRemaining")) $("budgetRemaining").textContent = formatMoney(budget - expenses);
  if ($("monthlyBudgetDisplay")) $("monthlyBudgetDisplay").textContent = formatMoney(budget);

  const transactionList = $("transactionList");
  if (transactionList) {
    transactionList.innerHTML = transactions.length
      ? transactions.map((item, index) => `
          <div class="planner-list-item">
            <span>
              <strong>${escapeHTML(item.label)}</strong>
              <small style="display:block;">${formatDate(item.date)}</small>
            </span>
            <span>${item.type === "income" ? "+" : "-"}${formatMoney(item.amount)}</span>
            <button type="button" onclick="deleteTransaction(${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("Your spending will appear here 💗");
  }

  const savingsContainer = $("savingsGoals");
  if (savingsContainer) {
    const items = getArray("savingsGoals");
    savingsContainer.innerHTML = items.length
      ? items.map((item, index) => {
          const percent = Math.min(100, item.saved / item.target * 100);
          return `
            <div class="mini-card" style="margin:10px 0;">
              <div style="display:flex;justify-content:space-between;gap:8px;">
                <strong>${escapeHTML(item.name)}</strong>
                <button type="button" onclick="deleteSavingsGoal(${index})">×</button>
              </div>
              <p>${formatMoney(item.saved)} of ${formatMoney(item.target)}</p>
              <div style="height:8px;background:#f4e1e9;border-radius:20px;overflow:hidden;">
                <div style="height:100%;width:${percent}%;background:#d99bb6;"></div>
              </div>
              <div style="display:flex;gap:6px;margin-top:8px;">
                <input id="savingsAdd_${index}" type="number" min="0.01" step="0.01" placeholder="Amount to save">
                <button type="button" onclick="updateSavings(${index})">Add</button>
              </div>
            </div>
          `;
        }).join("")
      : emptyMessage("Your savings dreams will appear here 🎀");
  }

  const billsContainer = $("financeBills");
  if (billsContainer) {
    const bills = getArray("financeBills");
    billsContainer.innerHTML = bills.length
      ? bills.map((bill, index) => `
          <div class="planner-list-item">
            <label style="display:flex;align-items:center;gap:8px;flex:1;">
              <input type="checkbox" ${bill.paid ? "checked" : ""}
                onchange="toggleBill(${index})">
              <span>
                ${escapeHTML(bill.name)}
                <small style="display:block;">${formatDate(bill.date)} · ${formatMoney(bill.amount)}</small>
              </span>
            </label>
            <button type="button" onclick="deleteBill(${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("No bills added yet 🌸");
  }
}

/* ---------------------------------------------------------
   15. JOURNAL & PERSONAL GROWTH
--------------------------------------------------------- */

function addJournalEntry() {
  const input = $("journalEntry");
  if (!input?.value.trim()) {
    showToast("Write a little something first ♡");
    return;
  }

  const entries = getArray("journalEntries");
  entries.unshift({
    id: uid(),
    text: input.value.trim(),
    date: todayKey()
  });

  save("journalEntries", entries);
  input.value = "";
  renderJournal();
  showToast("Your thoughts have been saved 🌷");
}

function deleteJournalEntry(index) {
  const entries = getArray("journalEntries");
  entries.splice(index, 1);
  save("journalEntries", entries);
  renderJournal();
}

function addJournalGratitude() {
  const input = $("journalGratitude");
  if (!input?.value.trim()) {
    showToast("Add something you're grateful for ♡");
    return;
  }

  const items = getArray("journalGratitude");
  items.unshift({ text: input.value.trim(), date: todayKey() });
  save("journalGratitude", items);
  input.value = "";
  renderJournal();
}

function addMonthlyReflection() {
  const input = $("reflectionInput");
  if (!input?.value.trim()) {
    showToast("Write your reflection first 🌸");
    return;
  }

  const items = getArray("monthlyReflections");
  items.unshift({
    text: input.value.trim(),
    month: new Date().toLocaleDateString(undefined, { month: "long", year: "numeric" }),
    date: todayKey()
  });

  save("monthlyReflections", items);
  input.value = "";
  renderJournal();
}

function renderJournal() {
  const entries = $("journalEntries");
  if (entries) {
    const items = getArray("journalEntries");
    entries.innerHTML = items.length
      ? items.map((item, index) => `
          <article class="mini-card" style="margin:10px 0;">
            <small>${formatDate(item.date)}</small>
            <p style="white-space:pre-wrap;">${escapeHTML(item.text)}</p>
            <button type="button" onclick="deleteJournalEntry(${index})">Delete</button>
          </article>
        `).join("")
      : emptyMessage("Your journal pages are waiting for you ♡");
  }

  const gratitude = $("gratitudeMemories");
  if (gratitude) {
    const items = getArray("journalGratitude");
    gratitude.innerHTML = items.length
      ? items.map(item => `
          <div class="planner-list-item">
            <span>♡ ${escapeHTML(item.text)}</span>
            <small>${formatDate(item.date)}</small>
          </div>
        `).join("")
      : emptyMessage("Little things worth remembering 🌷");
  }

  const reflections = $("monthlyReflections");
  if (reflections) {
    const items = getArray("monthlyReflections");
    reflections.innerHTML = items.length
      ? items.map(item => `
          <article class="mini-card" style="margin:10px 0;">
            <strong>${escapeHTML(item.month)}</strong>
            <p>${escapeHTML(item.text)}</p>
          </article>
        `).join("")
      : emptyMessage("Your monthly reflections will appear here ✨");
  }
}

/* ---------------------------------------------------------
   16. LIFESTYLE & HOME
--------------------------------------------------------- */

function addHomeRoutine() {
  const input = $("routineInput");
  if (!input?.value.trim()) {
    showToast("Add a home routine first 🏡");
    return;
  }

  const items = getArray("homeRoutines");
  items.push({ id: uid(), text: input.value.trim(), done: false });
  save("homeRoutines", items);
  input.value = "";
  renderLifestyle();
}

function toggleHomeRoutine(index) {
  const items = getArray("homeRoutines");
  if (!items[index]) return;
  items[index].done = !items[index].done;
  save("homeRoutines", items);
  renderLifestyle();
}

function addShoppingItem() {
  const input = $("shoppingInput");
  if (!input?.value.trim()) {
    showToast("Add something to your shopping list 🛍️");
    return;
  }

  const items = getArray("shoppingList");
  items.push({ id: uid(), text: input.value.trim(), done: false });
  save("shoppingList", items);
  input.value = "";
  renderLifestyle();
}

function toggleShoppingItem(index) {
  const items = getArray("shoppingList");
  if (!items[index]) return;
  items[index].done = !items[index].done;
  save("shoppingList", items);
  renderLifestyle();
}

function addBucketItem() {
  const input = $("bucketInput");
  if (!input?.value.trim()) {
    showToast("Add a dream to your bucket list ✨");
    return;
  }

  const items = getArray("bucketList");
  items.push({ id: uid(), text: input.value.trim(), done: false });
  save("bucketList", items);
  input.value = "";
  renderLifestyle();
}

function toggleBucketItem(index) {
  const items = getArray("bucketList");
  if (!items[index]) return;
  items[index].done = !items[index].done;
  save("bucketList", items);
  renderLifestyle();
}

function addVisionItem() {
  const input = $("visionInput");
  if (!input?.value.trim()) {
    showToast("Add a little vision or dream ♡");
    return;
  }

  const items = getArray("visionBoard");
  items.push({ id: uid(), text: input.value.trim() });
  save("visionBoard", items);
  input.value = "";
  renderLifestyle();
}

function deleteVisionItem(index) {
  const items = getArray("visionBoard");
  items.splice(index, 1);
  save("visionBoard", items);
  renderLifestyle();
}

function renderLifestyle() {
  const mappings = [
    ["homeRoutines", "homeRoutines", "No home routines yet 🏡", "toggleHomeRoutine"],
    ["shoppingList", "shoppingList", "Your shopping list is empty 🛍️", "toggleShoppingItem"],
    ["bucketList", "bucketList", "Dream a little bigger ✨", "toggleBucketItem"]
  ];

  mappings.forEach(([key, id, empty, toggle]) => {
    const container = $(id);
    if (!container) return;

    const items = getArray(key);
    container.innerHTML = items.length
      ? items.map((item, index) => `
          <div class="planner-list-item ${item.done ? "completed" : ""}">
            <label style="display:flex;gap:8px;align-items:center;flex:1;">
              <input type="checkbox" ${item.done ? "checked" : ""}
                onchange="${toggle}(${index})">
              <span>${escapeHTML(item.text)}</span>
            </label>
          </div>
        `).join("")
      : emptyMessage(empty);
  });

  const vision = $("visionBoard");
  if (vision) {
    const items = getArray("visionBoard");
    vision.innerHTML = items.length
      ? items.map((item, index) => `
          <div class="mini-card" style="margin:8px 0;">
            <span>♡ ${escapeHTML(item.text)}</span>
            <button type="button" onclick="deleteVisionItem(${index})">×</button>
          </div>
        `).join("")
      : emptyMessage("Your dreams and inspirations will live here 🎀");
  }
}

/* ---------------------------------------------------------
   17. SETTINGS, THEMES & WALLPAPER
--------------------------------------------------------- */

function setTheme(theme) {
  const allowed = ["pink", "matcha", "lavender"];
  if (!allowed.includes(theme)) return;

  document.documentElement.dataset.theme = theme;
  document.body.dataset.theme = theme;
  save("theme", theme);
  showToast("Your planner has a fresh look ♡");
}

function loadTheme() {
  const theme = load("theme", "pink");
  const allowed = ["pink", "matcha", "lavender"];
  const selected = allowed.includes(theme) ? theme : "pink";

  document.documentElement.dataset.theme = selected;
  document.body.dataset.theme = selected;
}

function setWallpaper(value) {
  save("wallpaper", value);
  applyWallpaper();
}

function applyWallpaper() {
  const wallpaper = load("wallpaper", "");
  const target = document.body;

  if (!wallpaper) {
    target.style.backgroundImage = "";
    return;
  }

  if (wallpaper.startsWith("#") || wallpaper.startsWith("rgb")) {
    target.style.backgroundColor = wallpaper;
    target.style.backgroundImage = "";
  } else if (/^https:\/\/.+/i.test(wallpaper)) {
    target.style.backgroundImage = `url("${wallpaper.replace(/["\\]/g, "")}")`;
    target.style.backgroundSize = "cover";
    target.style.backgroundAttachment = "fixed";
  }
}

function updatePlannerName(value) {
  save("plannerName", value);
  const display = $("plannerNameDisplay");
  if (display) display.textContent = value || "Productive";
}

function saveBannerName() {
  const input = $("bannerNameInput");
  if (!input) return;
  updatePlannerName(input.value);
  showToast("Your planner name is saved ♡");
}

function loadPlannerName() {
  const name = load("plannerName", "Productive");
  const display = $("plannerNameDisplay");
  const input = $("bannerNameInput");

  if (display) display.textContent = name;
  if (input) input.value = name;
}

/* ---------------------------------------------------------
   18. CUSTOM LINKS & CUSTOM SECTIONS
--------------------------------------------------------- */

function addCustomLink() {
  const name = $("customAppName");
  const url = $("customAppUrl");

  if (!name?.value.trim() || !url?.value.trim()) {
    showToast("Add both a name and a link ♡");
    return;
  }

  let safeUrl;
  try {
    safeUrl = new URL(url.value.trim());
  } catch {
    showToast("Please enter a valid website link.");
    return;
  }

  if (!["http:", "https:"].includes(safeUrl.protocol)) {
    showToast("Only web links are supported.");
    return;
  }

  const links = getArray("customLinks");
  links.push({ name: name.value.trim(), url: safeUrl.href });
  save("customLinks", links);

  name.value = "";
  url.value = "";
  renderCustomLinks();
}

function deleteCustomLink(index) {
  const links = getArray("customLinks");
  links.splice(index, 1);
  save("customLinks", links);
  renderCustomLinks();
}

function renderCustomLinks() {
  const container = $("customLinksList");
  if (!container) return;

  const links = getArray("customLinks");
  container.innerHTML = links.length
    ? links.map((link, index) => `
        <div class="planner-list-item">
          <a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">
            ${escapeHTML(link.name)}
          </a>
          <button type="button" onclick="deleteCustomLink(${index})">×</button>
        </div>
      `).join("")
    : emptyMessage("Your favourite links will appear here ♡");
}

function addCustomSection() {
  const name = $("customSectionName");
  const content = $("customSectionContent");

  if (!name?.value.trim()) {
    showToast("Give your section a name 🌸");
    return;
  }

  const sections = getArray("customSections");
  sections.push({
    id: uid(),
    name: name.value.trim(),
    content: content?.value.trim() || ""
  });

  save("customSections", sections);
  name.value = "";
  if (content) content.value = "";
  renderCustomSections();
}

function deleteCustomSection(index) {
  const sections = getArray("customSections");
  sections.splice(index, 1);
  save("customSections", sections);
  renderCustomSections();
}

function renderCustomSections() {
  const container = $("customSectionsList");
  if (!container) return;

  const sections = getArray("customSections");
  container.innerHTML = sections.length
    ? sections.map((section, index) => `
        <article class="mini-card" style="margin:10px 0;">
          <div style="display:flex;justify-content:space-between;gap:8px;">
            <strong>${escapeHTML(section.name)}</strong>
            <button type="button" onclick="deleteCustomSection(${index})">×</button>
          </div>
          <p style="white-space:pre-wrap;">${escapeHTML(section.content)}</p>
        </article>
      `).join("")
    : emptyMessage("Create your own little planner sections ♡");
}

/* ---------------------------------------------------------
   19. BACKUP & RESTORE
--------------------------------------------------------- */

function downloadBackup() {
  const data = {};

  Object.keys(localStorage).forEach(key => {
    if (key.startsWith(STORAGE_PREFIX)) {
      data[key] = localStorage.getItem(key);
    }
  });

  const backup = {
    app: "Productive",
    version: 2,
    exportedAt: new Date().toISOString(),
    data
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "productive-backup-" + todayKey() + ".json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showToast("Your backup is ready ♡");
}

function importBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);
      const data = backup.data || backup;

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid backup");
      }

      let imported = 0;

      Object.entries(data).forEach(([key, value]) => {
        if (!key.startsWith(STORAGE_PREFIX)) return;

        if (typeof value === "string") {
          localStorage.setItem(key, value);
          imported++;
        } else {
          localStorage.setItem(key, JSON.stringify(value));
          imported++;
        }
      });

      renderEverything();
      loadTheme();
      loadPlannerName();

      showToast(imported + " saved items restored ♡");
    } catch (error) {
      showToast("That backup file couldn't be read.");
    }

    event.target.value = "";
  };

  reader.onerror = () => showToast("Couldn't read that backup file.");
  reader.readAsText(file);
}

/* ---------------------------------------------------------
   20. QIBLA DIRECTION
--------------------------------------------------------- */

function findQibla() {
  const output = $("qiblaResult") || $("qiblaDirection");

  if (!navigator.geolocation) {
    if (output) output.textContent = "Location is not available in this browser.";
    return;
  }

  if (output) output.textContent = "Finding your direction…";

  navigator.geolocation.getCurrentPosition(position => {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    const kaabaLat = 21.4225 * Math.PI / 180;
    const kaabaLon = 39.8262 * Math.PI / 180;
    const userLat = latitude * Math.PI / 180;
    const userLon = longitude * Math.PI / 180;

    const difference = kaabaLon - userLon;

    const y = Math.sin(difference);
    const x = Math.cos(userLat) * Math.tan(kaabaLat) -
      Math.sin(userLat) * Math.cos(difference);

    const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;

    if (output) {
      output.textContent = `Qibla direction: ${Math.round(bearing)}° from true north.`;
    }
  }, () => {
    if (output) output.textContent = "Location permission was not granted. Please allow location access to calculate Qibla.";
  }, {
    enableHighAccuracy: true,
    timeout: 10000
  });
}

/* ---------------------------------------------------------
   21. YEARLY GOALS
--------------------------------------------------------- */

function addYearlyGoal() {
  const input = $("yearlyGoalInput");
  if (!input?.value.trim()) {
    showToast("Write a yearly goal first ✨");
    return;
  }

  const goals = getArray("yearlyGoals");
  goals.push({ id: uid(), text: input.value.trim(), done: false });
  save("yearlyGoals", goals);
  input.value = "";
  renderYearlyGoals();
}

function toggleYearlyGoal(index) {
  const goals = getArray("yearlyGoals");
  if (!goals[index]) return;
  goals[index].done = !goals[index].done;
  save("yearlyGoals", goals);
  renderYearlyGoals();
}

function renderYearlyGoals() {
  const container = $("yearlyGoalsList");
  if (!container) return;

  const goals = getArray("yearlyGoals");
  container.innerHTML = goals.length
    ? goals.map((goal, index) => `
        <div class="planner-list-item ${goal.done ? "completed" : ""}">
          <label style="display:flex;gap:8px;align-items:center;">
            <input type="checkbox" ${goal.done ? "checked" : ""}
              onchange="toggleYearlyGoal(${index})">
            <span>${escapeHTML(goal.text)}</span>
          </label>
        </div>
      `).join("")
    : emptyMessage("Your yearly dreams will appear here 🎀");
}

/* ---------------------------------------------------------
   22. RENDER EVERYTHING
--------------------------------------------------------- */

function renderAll() {
  renderGoals();
  renderTimetable();
  renderMeals();
  renderGratitude();
  renderMood();
  renderReminders();
  renderWater();
  loadMindset();
  updatePomodoroDisplay();
}

function renderEverything() {
  renderAll();
  renderHome();
  renderCalendar();
  renderGoalsCentre();
  renderStudy();
  renderDeen();
  renderWellness();
  renderWeek();
  renderBudget();
  renderJournal();
  renderLifestyle();
  renderCustomLinks();
  renderCustomSections();
  renderYearlyGoals();
  loadTheme();
  loadPlannerName();
  applyWallpaper();
}

/* ---------------------------------------------------------
   23. FIRST LOAD & BUTTON CONNECTIONS
--------------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  renderEverything();

  // Keep the planner's saved name in the settings input.
  $("bannerNameInput")?.addEventListener("input", event => {
    updatePlannerName(event.target.value);
  });

  // Save the custom Dhikr phrase when the user presses Enter.
  $("customDhikr")?.addEventListener("keydown", event => {
    if (event.key === "Enter") saveCustomDhikr();
  });

  // Restore the last open tab, otherwise start at Home.
  const savedTab = load("lastTab", "home");
  const allowedTabs = [
    "home", "calendar", "daily", "goals", "study",
    "deen", "wellness", "week", "budget", "journal",
    "lifestyle", "sync"
  ];

  switchTab(allowedTabs.includes(savedTab) ? savedTab : "home");

  // Set a friendly date label if the HTML includes one.
  if ($("todayDate")) $("todayDate").textContent = todayLabel();

  // Hide the transaction modal on first load.
  closeTransactionModal();
});
