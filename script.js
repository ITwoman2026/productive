
/* =========================================================
   PRODUCTIVE 🌸 — COMPLETE PLANNER JAVASCRIPT
   Coquette pink aesthetic | Local storage | Mobile friendly
   ========================================================= */

"use strict";

/* =========================================================
   1. STORAGE AND GENERAL HELPERS
   ========================================================= */

const STORAGE_PREFIX = "productive_";

const $ = (id) => document.getElementById(id);

function load(key, fallback = null) {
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
    console.error("Could not save:", key, error);
    showToast("Couldn't save. Your browser storage may be full.");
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
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value + "T00:00:00");
  if (Number.isNaN(date.getTime())) return value;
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
    month: "long",
    year: "numeric"
  });
}

function getArray(key) {
  const result = load(key, []);
  return Array.isArray(result) ? result : [];
}

function getNumber(key, fallback = 0) {
  const value = Number(load(key, fallback));
  return Number.isFinite(value) ? value : fallback;
}

function getInput(...ids) {
  for (const id of ids) {
    const element = $(id);
    if (element) return element;
  }
  return null;
}

function inputValue(...ids) {
  return getInput(...ids)?.value?.trim() || "";
}

function clearInput(...ids) {
  const element = getInput(...ids);
  if (element) element.value = "";
}

function showToast(message) {
  let toast = $("toast");

  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }

  toast.textContent = message;
  toast.style.display = "block";

  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => {
    toast.style.display = "none";
  }, 2600);
}

function emptyMessage(message = "Nothing here yet. Add something lovely! ♡") {
  return `<div class="empty-state">${escapeHTML(message)}</div>`;
}

function renderList(containerId, items, formatter, emptyText) {
  const container = $(containerId);
  if (!container) return;

  container.innerHTML = items.length
    ? items.map(formatter).join("")
    : emptyMessage(emptyText);
}

function addToList(key, value) {
  const items = getArray(key);
  items.unshift({
    id: uid(),
    text: value,
    created: new Date().toISOString()
  });
  save(key, items);
  return items;
}

function deleteFromList(key, id, renderFunction) {
  if (!confirm("Delete this item?")) return;
  save(key, getArray(key).filter(item => item.id !== id));
  if (renderFunction) renderFunction();
  showToast("Removed ♡");
}

function toggleArrayItem(key, id, renderFunction) {
  const items = getArray(key).map(item =>
    item.id === id ? { ...item, done: !item.done } : item
  );
  save(key, items);
  if (renderFunction) renderFunction();
}

/* =========================================================
   2. NAVIGATION
   ========================================================= */

const tabNames = [
  "home", "calendar", "daily", "goals", "study", "deen",
  "wellness", "week", "budget", "journal", "lifestyle", "sync"
];

function switchTab(tab, button) {
  if (!tabNames.includes(tab)) return;

  document.querySelectorAll(".tab-content").forEach(section => {
    section.classList.remove("active");
    section.style.display = "none";
  });

  const target = $("tab-" + tab);
  if (target) {
    target.style.display = "block";
    target.classList.add("active");
  }

  document.querySelectorAll(".bottom-nav button, #bottomNav button, nav.bottom-nav button")
    .forEach(item => item.classList.remove("active"));

  if (button) {
    button.classList.add("active");
  } else {
    const navButton = document.querySelector(
      `[onclick*="switchTab('${tab}'"]`
    );
    if (navButton) navButton.classList.add("active");
  }

  save("lastTab", tab);

  if (tab === "home") renderHome();
  if (tab === "calendar") renderCalendar();
  if (tab === "deen") renderDeen();
  if (tab === "budget") renderBudget();
}

/* =========================================================
   3. DAILY TASKS
   ========================================================= */

function addGoal() {
  const text = inputValue("goalInput", "dailyGoalInput", "taskInput");
  if (!text) return showToast("Write a little task first ♡");

  const items = getArray("dailyGoals");
  items.push({ id: uid(), text, done: false, date: todayKey() });
  save("dailyGoals", items);

  clearInput("goalInput", "dailyGoalInput", "taskInput");
  renderGoals();
  renderHome();
  showToast("Task added 🌸");
}

function toggleGoal(id) {
  const items = getArray("dailyGoals").map(item =>
    item.id === id ? { ...item, done: !item.done } : item
  );
  save("dailyGoals", items);
  renderGoals();
  renderHome();
}

function deleteGoal(id) {
  deleteFromList("dailyGoals", id, renderGoals);
  renderHome();
}

function renderGoals() {
  const items = getArray("dailyGoals");
  const todayItems = items.filter(item => item.date === todayKey());

  renderList(
    "goalsList",
    todayItems,
    item => `
      <div class="planner-list-item">
        <input type="checkbox" ${item.done ? "checked" : ""}
          onchange="toggleGoal('${item.id}')">
        <span style="${item.done ? "text-decoration:line-through;opacity:.6;" : ""}">
          ${escapeHTML(item.text)}
        </span>
        <button class="danger" onclick="deleteGoal('${item.id}')">×</button>
      </div>`,
    "Your daily task list is waiting for you ♡"
  );
}

function addTimetable() {
  const task = inputValue("ttTask");
  const start = inputValue("ttStart");
  const end = inputValue("ttEnd");

  if (!task) return showToast("Add a timetable activity first ♡");

  const items = getArray("timetable");
  items.push({ id: uid(), task, start, end, date: todayKey() });
  save("timetable", items);

  clearInput("ttTask", "ttStart", "ttEnd");
  renderTimetable();
  showToast("Added to your timetable ♡");
}

function deleteTimetable(id) {
  deleteFromList("timetable", id, renderTimetable);
}

function renderTimetable() {
  const items = getArray("timetable").filter(item => item.date === todayKey());

  renderList("timetableList", items, item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.start)}${item.end ? " – " + escapeHTML(item.end) : ""}</span>
      <strong>${escapeHTML(item.task)}</strong>
      <button class="danger" onclick="deleteTimetable('${item.id}')">×</button>
    </div>
  `);
}

function addMeal() {
  const text = inputValue("mealInput", "mealName");
  if (!text) return showToast("Add a meal first ♡");

  const type = inputValue("mealType") || "Meal";
  const items = getArray("meals");
  items.push({ id: uid(), text, type, date: todayKey() });
  save("meals", items);

  clearInput("mealInput", "mealName");
  renderMeals();
  showToast("Meal added 🍓");
}

function deleteMeal(id) {
  deleteFromList("meals", id, renderMeals);
}

function renderMeals() {
  const items = getArray("meals").filter(item => item.date === todayKey());

  renderList("mealList", items, item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.type)}</span>
      <strong>${escapeHTML(item.text)}</strong>
      <button class="danger" onclick="deleteMeal('${item.id}')">×</button>
    </div>
  `);
}

function addGratitude() {
  const text = inputValue("gratitudeInput");
  if (!text) return showToast("Write something you're grateful for ♡");

  const items = getArray("dailyGratitude");
  items.unshift({ id: uid(), text, date: todayKey() });
  save("dailyGratitude", items);

  clearInput("gratitudeInput");
  renderGratitude();
  showToast("A little gratitude saved ♡");
}

function deleteGratitude(id) {
  deleteFromList("dailyGratitude", id, renderGratitude);
}

function renderGratitude() {
  const items = getArray("dailyGratitude").filter(item => item.date === todayKey());

  renderList("gratitudeList", items, item => `
    <div class="planner-list-item">
      <span>♡ ${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteGratitude('${item.id}')">×</button>
    </div>
  `);
}

function saveMindset() {
  const text = inputValue("mindsetInput");
  save("mindset_" + todayKey(), text);
  showToast("Your thoughts have been saved ♡");
}

function loadMindset() {
  const element = $("mindsetInput");
  if (element) element.value = load("mindset_" + todayKey(), "");
}

function saveMood() {
  const mood = inputValue("moodSelect", "dailyMood", "checkinMood");
  if (!mood) return showToast("Choose your mood first ♡");

  const items = getArray("moodHistory");
  items.unshift({ id: uid(), mood, date: todayKey() });
  save("moodHistory", items);
  renderMood();
  showToast("Mood saved ♡");
}

function renderMood() {
  const items = getArray("moodHistory");
  renderList("moodHistory", items, item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.mood)}</span>
      <small>${formatDate(item.date)}</small>
    </div>
  `);
}

function addReminder() {
  const text = inputValue("reminderInput");
  if (!text) return showToast("Write a reminder first ♡");

  const items = getArray("reminders");
  items.unshift({ id: uid(), text, date: todayKey(), done: false });
  save("reminders", items);

  clearInput("reminderInput");
  renderReminders();
  showToast("Reminder saved ♡");
}

function toggleReminder(id) {
  toggleArrayItem("reminders", id, renderReminders);
}

function deleteReminder(id) {
  deleteFromList("reminders", id, renderReminders);
}

function renderReminders() {
  renderList("reminderList", getArray("reminders"), item => `
    <div class="planner-list-item">
      <input type="checkbox" ${item.done ? "checked" : ""}
        onchange="toggleReminder('${item.id}')">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteReminder('${item.id}')">×</button>
    </div>
  `);
}

function shareWin() {
  const text = inputValue("winInput");
  if (!text) return showToast("Add a little win first ♡");

  const items = getArray("dailyWins");
  items.unshift({ id: uid(), text, date: todayKey() });
  save("dailyWins", items);
  clearInput("winInput");
  renderHome();
  showToast("Your win has been saved! ✨");
}

/* =========================================================
   4. WATER TRACKER
   ========================================================= */

function waterCount() {
  return getNumber("water_" + todayKey(), 0);
}

function waterGoal() {
  return getNumber("waterGoal", 8);
}

function changeWater(amount) {
  const next = Math.max(0, waterCount() + amount);
  save("water_" + todayKey(), next);
  renderWater();
}

function addWater() {
  changeWater(1);
  showToast("A little hydration 💧");
}

function removeWater() {
  changeWater(-1);
}

function setWaterGoal() {
  const value = Number(inputValue("waterGoalInput"));
  if (!Number.isFinite(value) || value < 1) {
    return showToast("Choose a valid water goal");
  }

  save("waterGoal", value);
  renderWater();
  showToast("Water goal updated ♡");
}

function renderWater() {
  const count = waterCount();
  const goal = waterGoal();
  const percentage = Math.min(100, Math.round((count / goal) * 100));

  const countElement = $("waterCount");
  if (countElement) countElement.textContent = count;

  const progress = $("waterProgress");
  if (progress) {
    progress.style.width = percentage + "%";
    progress.textContent = percentage + "%";
  }

  const goalInput = $("waterGoalInput");
  if (goalInput && !goalInput.value) goalInput.value = goal;

  const display = $("waterDisplay");
  if (display) display.textContent = `${count} / ${goal} glasses`;
}

/* =========================================================
   5. POMODORO TIMER
   ========================================================= */

let pomodoroSeconds = 25 * 60;
let pomodoroInterval = null;
let pomodoroRunning = false;

function updatePomodoroDisplay() {
  const minutes = Math.floor(pomodoroSeconds / 60);
  const seconds = pomodoroSeconds % 60;
  const text = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const display = getInput("pomodoroTimer", "timerDisplay");
  if (display) display.textContent = text;
}

function setPomodoro() {
  const minutes = Number(inputValue("pomodoroMinutes")) || 25;
  if (minutes < 1 || minutes > 180) {
    return showToast("Choose between 1 and 180 minutes");
  }

  pausePomodoro();
  pomodoroSeconds = minutes * 60;
  updatePomodoroDisplay();
}

function startPomodoro() {
  if (pomodoroRunning) return;

  pomodoroRunning = true;
  pomodoroInterval = setInterval(() => {
    if (pomodoroSeconds > 0) {
      pomodoroSeconds--;
      updatePomodoroDisplay();
    } else {
      pausePomodoro();
      showToast("Focus session complete! Take a little break 🌸");
    }
  }, 1000);
}

function pausePomodoro() {
  pomodoroRunning = false;
  clearInterval(pomodoroInterval);
  pomodoroInterval = null;
}

function resetPomodoro() {
  pausePomodoro();
  const minutes = Number(inputValue("pomodoroMinutes")) || 25;
  pomodoroSeconds = minutes * 60;
  updatePomodoroDisplay();
}

/* =========================================================
   6. HOME DASHBOARD
   ========================================================= */

function renderHome() {
  const tasks = getArray("dailyGoals").filter(item => item.date === todayKey());
  const completed = tasks.filter(item => item.done).length;
  const percentage = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  const progress = $("homeProgress");
  if (progress) progress.textContent = percentage + "%";

  const bar = $("homeProgressBar");
  if (bar) bar.style.width = percentage + "%";

  const date = $("todayDate");
  if (date) date.textContent = todayLabel();

  renderList("homeTasks", tasks, item => `
    <div class="planner-list-item">
      <span>${item.done ? "♡" : "○"} ${escapeHTML(item.text)}</span>
    </div>
  `, "No tasks yet. Add a little task to begin ♡");

  const upcoming = getArray("calendarEvents")
    .filter(item => item.date && item.date >= todayKey())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  renderList("homeUpcoming", upcoming, item => `
    <div class="planner-list-item">
      <span>♡ ${escapeHTML(item.title)}</span>
      <small>${formatDate(item.date)}</small>
    </div>
  `, "No upcoming events.");

  const wins = getArray("dailyWins").filter(item => item.date === todayKey());
  renderList("homeAchievements", wins, item => `
    <div class="planner-list-item">✨ ${escapeHTML(item.text)}</div>
  `, "Your little wins will appear here.");

  const affirmation = $("dailyAffirmation");
  if (affirmation && !affirmation.textContent.trim()) {
    affirmation.textContent = "You are allowed to grow at your own pace. ♡";
  }
}

/* =========================================================
   7. CALENDAR AND EVENTS
   ========================================================= */

let calendarMonth = new Date().getMonth();
let calendarYear = new Date().getFullYear();

function addCalendarEvent() {
  const title = inputValue("eventTitle", "calendarEventTitle");
  const date = inputValue("eventDate", "calendarEventDate");
  const type = inputValue("eventType") || "Event";

  if (!title || !date) {
    return showToast("Add an event name and date ♡");
  }

  const items = getArray("calendarEvents");
  items.push({ id: uid(), title, date, type });
  save("calendarEvents", items);

  clearInput("eventTitle", "calendarEventTitle");
  clearInput("eventDate", "calendarEventDate");

  renderCalendar();
  renderHome();
  showToast("Event added to your calendar ♡");
}

function deleteCalendarEvent(id) {
  deleteFromList("calendarEvents", id, renderCalendar);
  renderHome();
}

function previousMonth() {
  calendarMonth--;
  if (calendarMonth < 0) {
    calendarMonth = 11;
    calendarYear--;
  }
  renderCalendar();
}

function nextMonth() {
  calendarMonth++;
  if (calendarMonth > 11) {
    calendarMonth = 0;
    calendarYear++;
  }
  renderCalendar();
}

function renderCalendar() {
  const container = $("calendarApp");
  if (!container) {
    renderCalendarEvents();
    return;
  }

  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();

  const monthName = new Date(calendarYear, calendarMonth)
    .toLocaleDateString(undefined, { month: "long", year: "numeric" });

  let html = `
    <div class="calendar-heading">
      <button class="secondary" onclick="previousMonth()">‹</button>
      <strong>${monthName}</strong>
      <button class="secondary" onclick="nextMonth()">›</button>
    </div>
    <div class="calendar-grid">
        .map(day => `<div class="calendar-day"><strong>${day}</strong></div>`).join("")}
  `;

  for (let i = 0; i < firstDay; i++) {
    html += `<div></div>`;
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = [
      calendarYear,
      String(calendarMonth + 1).padStart(2, "0"),
      String(day).padStart(2, "0")
    ].join("-");

    const hasEvent = getArray("calendarEvents").some(item => item.date === dateKey);
    const isToday = dateKey === todayKey();

    html += `
      <button class="calendar-day ${isToday ? "today" : ""}"
        onclick="selectCalendarDate('${dateKey}')">
        ${day}${hasEvent ? " ♡" : ""}
      </button>
    `;
  }

  html += "</div>";
  container.innerHTML = html;
  renderCalendarEvents();
}

function selectCalendarDate(date) {
  const dateInput = getInput("eventDate", "calendarEventDate");
  if (dateInput) dateInput.value = date;
  showToast("Selected " + formatDate(date));
}

function renderCalendarEvents() {
  const items = getArray("calendarEvents")
    .sort((a, b) => a.date.localeCompare(b.date));

  renderList("calendarEvents", items, item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.type || "Event")}</span>
      <strong>${escapeHTML(item.title)}</strong>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteCalendarEvent('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   8. GOALS CENTRE AND YEARLY GOALS
   ========================================================= */

function addBigGoal() {
  const text = inputValue("bigGoalInput", "goalCentreInput");
  if (!text) return showToast("Write a goal first ♡");

  const items = getArray("bigGoals");
  items.push({ id: uid(), text, done: false, created: todayKey() });
  save("bigGoals", items);

  clearInput("bigGoalInput", "goalCentreInput");
  renderBigGoals();
  showToast("Big goal added ✨");
}

function toggleBigGoal(id) {
  toggleArrayItem("bigGoals", id, renderBigGoals);
}

function deleteBigGoal(id) {
  deleteFromList("bigGoals", id, renderBigGoals);
}

function renderBigGoals() {
  renderList("goalsCentre", getArray("bigGoals"), item => `
    <div class="planner-list-item">
      <input type="checkbox" ${item.done ? "checked" : ""}
        onchange="toggleBigGoal('${item.id}')">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteBigGoal('${item.id}')">×</button>
    </div>
  `);

  const completed = getArray("bigGoals").filter(item => item.done);
  renderList("goalAchievements", completed, item => `
    <div class="planner-list-item">🏆 ${escapeHTML(item.text)}</div>
  `, "Your achievements will appear here.");
}

function addYearlyGoal() {
  const text = inputValue("yearlyGoalInput");
  if (!text) return showToast("Add a yearly goal first ♡");

  addToList("yearlyGoals", text);
  clearInput("yearlyGoalInput");
  renderYearlyGoals();
  showToast("Yearly goal saved ♡");
}

function deleteYearlyGoal(id) {
  deleteFromList("yearlyGoals", id, renderYearlyGoals);
}

function renderYearlyGoals() {
  renderList("yearlyGoalsList", getArray("yearlyGoals"), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteYearlyGoal('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   9. STUDY PLANNER
   ========================================================= */

function addSubject() {
  const text = inputValue("subjectInput");
  if (!text) return showToast("Enter a subject first ♡");

  addToList("studySubjects", text);
  clearInput("subjectInput");
  renderSubjects();
  showToast("Subject added 📚");
}

function deleteSubject(id) {
  deleteFromList("studySubjects", id, renderSubjects);
}

function renderSubjects() {
  renderList("studySubjects", getArray("studySubjects"), item => `
    <div class="planner-list-item">
      <span>📚 ${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteSubject('${item.id}')">×</button>
    </div>
  `);
}

function addStudySession() {
  const text = inputValue("studySessionInput");
  const date = inputValue("studySessionDate") || todayKey();
  if (!text) return showToast("Enter a study session first ♡");

  const items = getArray("studySessions");
  items.unshift({ id: uid(), text, date });
  save("studySessions", items);

  clearInput("studySessionInput");
  renderStudySessions();
  showToast("Study session saved ♡");
}

function deleteStudySession(id) {
  deleteFromList("studySessions", id, renderStudySessions);
}

function renderStudySessions() {
  renderList("studySessions", getArray("studySessions"), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteStudySession('${item.id}')">×</button>
    </div>
  `);
}

function addFlashcard() {
  const question = inputValue("flashcardQuestion");
  const answer = inputValue("flashcardAnswer");
  if (!question || !answer) {
    return showToast("Add both a question and an answer ♡");
  }

  const items = getArray("studyFlashcards");
  items.push({ id: uid(), question, answer });
  save("studyFlashcards", items);

  clearInput("flashcardQuestion", "flashcardAnswer");
  renderFlashcards();
  showToast("Flashcard saved ♡");
}

function deleteFlashcard(id) {
  deleteFromList("studyFlashcards", id, renderFlashcards);
}

function renderFlashcards() {
  renderList("studyFlashcards", getArray("studyFlashcards"), item => `
    <div class="flashcard">
      <strong>Q: ${escapeHTML(item.question)}</strong>
      <p>A: ${escapeHTML(item.answer)}</p>
      <button class="danger" onclick="deleteFlashcard('${item.id}')">Delete</button>
    </div>
  `);
}

function addExam() {
  const title = inputValue("examTitle");
  const date = inputValue("examDate");
  if (!title || !date) return showToast("Add the exam name and date ♡");

  const items = getArray("studyExams");
  items.push({ id: uid(), title, date });
  save("studyExams", items);

  clearInput("examTitle", "examDate");
  renderExams();
  showToast("Exam countdown saved ♡");
}

function deleteExam(id) {
  deleteFromList("studyExams", id, renderExams);
}

function renderExams() {
  renderList("studyExams", getArray("studyExams"), item => {
    const days = Math.ceil(
      (new Date(item.date + "T00:00:00") - new Date(todayKey() + "T00:00:00")) /
      86400000
    );

    return `
      <div class="planner-list-item">
        <strong>${escapeHTML(item.title)}</strong>
        <span>${days >= 0 ? days + " days to go" : "Date passed"}</span>
        <small>${formatDate(item.date)}</small>
        <button class="danger" onclick="deleteExam('${item.id}')">×</button>
      </div>
    `;
  });
}

/* =========================================================
   10. DEEN — SHARED HELPERS
   ========================================================= */

function deenLoad(key, fallback = null) {
  return load("deen_" + key, fallback);
}

function deenSave(key, value) {
  return save("deen_" + key, value);
}

/* =========================================================
   11. SALAH TRACKER
   ========================================================= */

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
    <label class="planner-list-item">
      <input type="checkbox" ${record[name] ? "checked" : ""}
        onchange="toggleSalah('${name}',this.checked)">
      <span>${name}</span>
      <span style="margin-left:auto;">${record[name] ? "♡" : ""}</span>
    </label>
  `).join("");

  const progress = $("salahProgress");
  if (progress) {
    const completed = salahNames.filter(name => record[name]).length;
    progress.textContent = `${completed} / 5 prayers completed`;
  }
}

/* =========================================================
   12. SADAQAH
   ========================================================= */

function addSadaqah() {
  const text = inputValue("sadaqahInput");
  if (!text) return showToast("Write your sadaqah first ♡");

  const items = deenLoad("sadaqah", []);
  items.unshift({ id: uid(), text, date: todayKey() });
  deenSave("sadaqah", items);

  clearInput("sadaqahInput");
  renderSadaqah();
  showToast("May it be accepted ♡");
}

function deleteSadaqah(id) {
  if (!confirm("Delete this entry?")) return;
  deenSave("sadaqah", deenLoad("sadaqah", []).filter(item => item.id !== id));
  renderSadaqah();
}

function renderSadaqah() {
  renderList("sadaqahList", deenLoad("sadaqah", []), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteSadaqah('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   13. TAHAJJUD
   ========================================================= */

function addTahajjud() {
  const time = inputValue("tahajjudTime");
  const items = deenLoad("tahajjud", []);
  items.unshift({ id: uid(), time, date: todayKey() });
  deenSave("tahajjud", items);

  const checkbox = $("tahajjudCheck");
  if (checkbox) checkbox.checked = false;

  renderTahajjud();
  showToast("Tahajjud entry saved ♡");
}

function renderTahajjud() {
  renderList("tahajjudList", deenLoad("tahajjud", []), item => `
    <div class="planner-list-item">
      <span>♡ ${formatDate(item.date)} ${escapeHTML(item.time || "")}</span>
    </div>
  `);
}

/* =========================================================
   14. DUAS
   ========================================================= */

function addDua() {
  const text = inputValue("duaInput");
  if (!text) return showToast("Write a dua first ♡");

  const items = deenLoad("duas", []);
  items.unshift({ id: uid(), text });
  deenSave("duas", items);

  clearInput("duaInput");
  renderDuas();
  showToast("Dua saved ♡");
}

function deleteDua(id) {
  if (!confirm("Delete this dua?")) return;
  deenSave("duas", deenLoad("duas", []).filter(item => item.id !== id));
  renderDuas();
}

function renderDuas() {
  renderList("duaList", deenLoad("duas", []), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteDua('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   15. DEEN GOALS
   ========================================================= */

function addDeenGoal() {
  const text = inputValue("deenGoalInput");
  if (!text) return showToast("Write a Deen goal first ♡");

  const items = deenLoad("deenGoals", []);
  items.push({ id: uid(), text, done: false });
  deenSave("deenGoals", items);

  clearInput("deenGoalInput");
  renderDeenGoals();
  showToast("Deen goal saved ♡");
}

function toggleDeenGoal(id) {
  const items = deenLoad("deenGoals", []).map(item =>
    item.id === id ? { ...item, done: !item.done } : item
  );
  deenSave("deenGoals", items);
  renderDeenGoals();
}

function deleteDeenGoal(id) {
  if (!confirm("Delete this goal?")) return;
  deenSave("deenGoals", deenLoad("deenGoals", []).filter(item => item.id !== id));
  renderDeenGoals();
}

function renderDeenGoals() {
  renderList("deenGoalsList", deenLoad("deenGoals", []), item => `
    <div class="planner-list-item">
      <input type="checkbox" ${item.done ? "checked" : ""}
        onchange="toggleDeenGoal('${item.id}')">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteDeenGoal('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   16. QURAN PROGRESS
   ========================================================= */

function saveQuranProgress() {
  const text = inputValue("quranInput");
  if (!text) return showToast("Add your Quran progress first ♡");

  const items = deenLoad("quranProgress", []);
  items.unshift({ id: uid(), text, date: todayKey() });
  deenSave("quranProgress", items);

  clearInput("quranInput");
  renderQuranProgress();
  showToast("Quran progress saved ♡");
}

function deleteQuranProgress(id) {
  if (!confirm("Delete this entry?")) return;
  deenSave("quranProgress", deenLoad("quranProgress", []).filter(item => item.id !== id));
  renderQuranProgress();
}

function renderQuranProgress() {
  renderList("quranProgress", deenLoad("quranProgress", []), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteQuranProgress('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   17. FASTING TRACKER
   ========================================================= */

function addFast() {
  const text = inputValue("fastNote") || "Fasting day";
  const items = deenLoad("fasting", []);
  items.unshift({ id: uid(), text, date: todayKey() });
  deenSave("fasting", items);

  clearInput("fastNote");
  renderFasting();
  showToast("Fasting entry saved ♡");
}

function deleteFast(id) {
  if (!confirm("Delete this entry?")) return;
  deenSave("fasting", deenLoad("fasting", []).filter(item => item.id !== id));
  renderFasting();
}

function renderFasting() {
  renderList("fastingList", deenLoad("fasting", []), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteFast('${item.id}')">×</button>
    </div>
  `);
}

/* =========================================================
   18. HADITH NOTES
   ========================================================= */

function addHadith() {
  const text = inputValue("hadithInput", "hadithText");
  const source = inputValue("hadithSource", "hadithRef");

  if (!text) return showToast("Add a hadith note first ♡");

  const items = deenLoad("hadithNotes", []);
  items.unshift({ id: uid(), text, source, date: todayKey() });
  deenSave("hadithNotes", items);

  clearInput("hadithInput", "hadithText");
  clearInput("hadithSource", "hadithRef");
  renderHadithNotes();
  showToast("Hadith note saved ♡");
}

function deleteHadith(id) {
  if (!confirm("Delete this note?")) return;
  deenSave("hadithNotes", deenLoad("hadithNotes", []).filter(item => item.id !== id));
  renderHadithNotes();
}

function renderHadithNotes() {
  renderList("hadithList", deenLoad("hadithNotes", []), item => `
    <div class="planner-list-item">
      <div>
        <p>${escapeHTML(item.text)}</p>
        <small>${escapeHTML(item.source || "")} ${formatDate(item.date)}</small>
      </div>
      <button class="danger" onclick="deleteHadith('${item.id}')">×</button>
    </div>
  `);
}

/* Hadith navigation controls: these do not invent hadith text. */
function prevHadith() {
  showToast("Add verified hadith content to browse it ♡");
}

function nextHadith() {
  showToast("Add verified hadith content to browse it ♡");
}

/* =========================================================
   19. DHIKR TASBIH COUNTER
   Existing storage keys are preserved.
   ========================================================= */

function getDhikrPhrase() {
  return load("deen_dhikrPhrase", "SubhanAllah");
}

function getDhikrCount() {
  return getNumber("deen_dhikrCount", 0);
}

function getDhikrTarget() {
  return getNumber("deen_dhikrTarget", 33);
}

function setDhikrPhrase() {
  const select = $("dhikrPhrase");
  const custom = inputValue("customDhikr");

  let phrase = select?.value || "SubhanAllah";

  if (phrase === "custom") {
    phrase = custom;
    if (!phrase) return showToast("Write your custom Dhikr first ♡");
  }

  save("deen_dhikrPhrase", phrase);
  renderDhikr();
  showToast("Dhikr selected ♡");
}

function saveCustomDhikr() {
  const custom = inputValue("customDhikr");
  if (!custom) return showToast("Write your custom Dhikr first ♡");

  save("deen_dhikrCustomPhrase", custom);
  save("deen_dhikrPhrase", custom);
  renderDhikr();
  showToast("Custom Dhikr saved ♡");
}

function setDhikrTarget() {
  const target = Number(inputValue("dhikrTarget"));
  if (![33, 100, 500, 1000].includes(target)) {
    return showToast("Choose a target of 33, 100, 500 or 1000");
  }

  save("deen_dhikrTarget", target);
  renderDhikr();
  showToast("Dhikr target updated ♡");
}

function countDhikr() {
  const next = getDhikrCount() + 1;
  save("deen_dhikrCount", next);

  const history = getArray("deen_dhikrHistory");
  history.push({ count: next, phrase: getDhikrPhrase(), date: todayKey() });
  save("deen_dhikrHistory", history);

  if (next === getDhikrTarget()) {
    showToast("Alhamdulillah! Target reached ✨");
  }

  renderDhikr();
}

function undoDhikr() {
  const next = Math.max(0, getDhikrCount() - 1);
  save("deen_dhikrCount", next);

  const history = getArray("deen_dhikrHistory");
  history.pop();
  save("deen_dhikrHistory", history);

  renderDhikr();
}

function resetDhikr() {
  if (!confirm("Reset your Dhikr count?")) return;
  save("deen_dhikrCount", 0);
  renderDhikr();
  showToast("Counter reset ♡");
}

function renderDhikr() {
  const count = getDhikrCount();
  const target = getDhikrTarget();
  const phrase = getDhikrPhrase();
  const percentage = Math.min(100, Math.round((count / target) * 100));

  const countElement = $("dhikrCount");
  if (countElement) countElement.textContent = count;

  const phraseSelect = $("dhikrPhrase");
  if (phraseSelect) {
    const options = Array.from(phraseSelect.options);
    const matching = options.find(option => option.value === phrase);
    if (matching) phraseSelect.value = phrase;
  }

  const targetInput = $("dhikrTarget");
  if (targetInput && !targetInput.value) targetInput.value = target;

  const progress = $("dhikrProgress");
  if (progress) {
    progress.textContent = `${count} / ${target} • ${percentage}%`;
  }

  const message = $("dhikrMessage");
  if (message) {
    message.textContent = percentage >= 100
      ? "Alhamdulillah, your target is complete! ♡"
      : "Keep going gently, one Dhikr at a time ♡";
  }

  const ring = $("dhikrRing");
  if (ring) {
    ring.style.background = `
      radial-gradient(circle, #fff 52%, transparent 53%),
      conic-gradient(#d98eaa ${percentage}%, #f8dce6 ${percentage}%)
    `;
  }
}

/* =========================================================
   20. QIBLA AND PRAYER LOCATION
   ========================================================= */

function findQibla() {
  const result = $("qiblaResult") || $("qiblaDirection");
  if (!result) return;

  result.textContent =
    "To find the Qibla accurately, use a trusted Qibla compass app or website and allow location access there.";
}

function detectSalahAndQibla() {
  findQibla();
  showToast("Qibla guidance opened ♡");
}

/* =========================================================
   21. WELLNESS TRACKER
   ========================================================= */

function addWorkout() {
  const text = inputValue("workoutInput");
  if (!text) return showToast("Add a workout first ♡");

  addToList("workouts", text);
  clearInput("workoutInput");
  renderWorkouts();
  showToast("Workout saved 💗");
}

function deleteWorkout(id) {
  deleteFromList("workouts", id, renderWorkouts);
}

function renderWorkouts() {
  renderList("workoutList", getArray("workouts"), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteWorkout('${item.id}')">×</button>
    </div>
  `);
}

function addCheckin() {
  const mood = inputValue("checkinMood", "wellnessMood");
  const note = inputValue("checkinNote");
  if (!mood && !note) return showToast("Add a mood or note first ♡");

  const items = getArray("wellnessCheckins");
  items.unshift({ id: uid(), mood, note, date: todayKey() });
  save("wellnessCheckins", items);

  clearInput("checkinNote");
  renderCheckins();
  showToast("Check-in saved ♡");
}

function renderCheckins() {
  renderList("checkinHistory", getArray("wellnessCheckins"), item => `
    <div class="planner-list-item">
      <div>
        <strong>${escapeHTML(item.mood || "Check-in")}</strong>
        <p>${escapeHTML(item.note || "")}</p>
        <small>${formatDate(item.date)}</small>
      </div>
    </div>
  `);
}

function addHabit() {
  const text = inputValue("habitInput");
  if (!text) return showToast("Add a habit first ♡");

  addToList("wellnessHabits", text);
  clearInput("habitInput");
  renderHabits();
  showToast("Habit added 🌷");
}

function deleteHabit(id) {
  deleteFromList("wellnessHabits", id, renderHabits);
}

function renderHabits() {
  renderList("habitList", getArray("wellnessHabits"), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteHabit('${item.id}')">×</button>
    </div>
  `);
}

function addSkincare() {
  const text = inputValue("skinInput");
  if (!text) return showToast("Add a skincare step first ♡");

  addToList("skincare", text);
  clearInput("skinInput");
  renderSkincare();
  showToast("Skincare step saved ♡");
}

function deleteSkincare(id) {
  deleteFromList("skincare", id, renderSkincare);
}

function renderSkincare() {
  renderList("skincareList", getArray("skincare"), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteSkincare('${item.id}')">×</button>
    </div>
  `);
}

function addHealthNote() {
  const text = inputValue("healthInput");
  if (!text) return showToast("Write a note first ♡");

  addToList("healthNotes", text);
  clearInput("healthInput");
  renderHealthNotes();
  showToast("Note saved ♡");
}

function deleteHealthNote(id) {
  deleteFromList("healthNotes", id, renderHealthNotes);
}

function renderHealthNotes() {
  renderList("healthNotes", getArray("healthNotes"), item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.text)}</span>
      <button class="danger" onclick="deleteHealthNote('${item.id}')">×</button>
    </div>
  `);
}

function savePeriod() {
  const date = inputValue("periodDate");
  if (!date) return showToast("Choose a date first ♡");

  const items = getArray("periodDates");
  items.unshift({ id: uid(), date });
  save("periodDates", items);
  renderPeriod();
  showToast("Date saved privately on this device ♡");
}

function renderPeriod() {
  renderList("periodHistory", getArray("periodDates"), item => `
    <div class="planner-list-item">
      <span>${formatDate(item.date)}</span>
    </div>
  `);
}

/* =========================================================
   22. WEEKLY PLANNER
   ========================================================= */

const weekDays = [
  "Monday", "Tuesday", "Wednesday", "Thursday",
  "Friday", "Saturday", "Sunday"
];

function addWeekSlotCard(day) {
  const input = $("weekTask_" + day);
  const text = input?.value?.trim();
  if (!text) return showToast("Write a task for " + day + " ♡");

  const items = getArray("weeklyTasks");
  items.push({ id: uid(), day, text });
  save("weeklyTasks", items);

  input.value = "";
  renderWeek();
  showToast("Weekly task added ♡");
}

function deleteWeekTask(id) {
  deleteFromList("weeklyTasks", id, renderWeek);
}

function renderWeek() {
  const container = $("weekGrid");
  if (!container) return;

  const items = getArray("weeklyTasks");

  container.innerHTML = weekDays.map(day => {
    const dayItems = items.filter(item => item.day === day);

    return `
      <div class="card">
        <h3>${day}</h3>
        <div>
          ${dayItems.length ? dayItems.map(item => `
            <div class="planner-list-item">
              <span>${escapeHTML(item.text)}</span>
              <button class="danger" onclick="deleteWeekTask('${item.id}')">×</button>
            </div>
          `).join("") : emptyMessage("A fresh day ♡")}
        </div>
        <input id="weekTask_${day}" placeholder="Add a task...">
        <button onclick="addWeekSlotCard('${day}')">＋ Add</button>
      </div>
    `;
  }).join("");
}

function saveWeeklyReflection() {
  const input = $("weeklyReflection");
  if (!input) return;
  save("weeklyReflection_" + todayKey(), input.value);
  showToast("Weekly reflection saved ♡");
}

/* =========================================================
   23. BUDGET AND FINANCE
   ========================================================= */

function saveBudget() {
  const value = Number(inputValue("monthlyBudgetInput", "budgetInput"));
  if (!Number.isFinite(value) || value < 0) {
    return showToast("Enter a valid budget amount");
  }

  save("monthlyBudget", value);
  renderBudget();
  showToast("Monthly budget saved ♡");
}

function addTransaction() {
  const label = inputValue("txLabel", "txName");
  const amount = Number(inputValue("txAmount"));
  const type = inputValue("txType") || "expense";
  const date = inputValue("txDate") || todayKey();

  if (!label || !Number.isFinite(amount) || amount <= 0) {
    return showToast("Enter a description and valid amount");
  }

  const items = getArray("transactions");
  items.unshift({ id: uid(), label, amount, type, date });
  save("transactions", items);

  clearInput("txLabel", "txName", "txAmount");
  renderBudget();
  showToast("Transaction saved ♡");
}

function deleteTransaction(id) {
  deleteFromList("transactions", id, renderBudget);
}

function addSavingsGoal() {
  const name = inputValue("savingsName");
  const amount = Number(inputValue("savingsAmount"));

  if (!name || !Number.isFinite(amount) || amount <= 0) {
    return showToast("Add a savings goal and target amount");
  }

  const items = getArray("savingsGoals");
  items.push({ id: uid(), name, amount, saved: 0 });
  save("savingsGoals", items);

  clearInput("savingsName", "savingsAmount");
  renderSavings();
  showToast("Savings goal added ♡");
}

function deleteSavingsGoal(id) {
  deleteFromList("savingsGoals", id, renderSavings);
}

function renderSavings() {
  renderList("savingsGoals", getArray("savingsGoals"), item => `
    <div class="planner-list-item">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <p>Target: ${Number(item.amount).toFixed(2)}</p>
      </div>
      <button class="danger" onclick="deleteSavingsGoal('${item.id}')">×</button>
    </div>
  `);
}

function addBill() {
  const name = inputValue("billName");
  const amount = Number(inputValue("billAmount"));
  const date = inputValue("billDate");

  if (!name || !Number.isFinite(amount) || amount < 0) {
    return showToast("Enter a bill name and valid amount");
  }

  const items = getArray("financeBills");
  items.push({ id: uid(), name, amount, date, paid: false });
  save("financeBills", items);

  clearInput("billName", "billAmount", "billDate");
  renderBills();
  showToast("Bill added ♡");
}

function toggleBill(id) {
  const items = getArray("financeBills").map(item =>
    item.id === id ? { ...item, paid: !item.paid } : item
  );
  save("financeBills", items);
  renderBills();
}

function deleteBill(id) {
  deleteFromList("financeBills", id, renderBills);
}

function renderBills() {
  renderList("financeBills", getArray("financeBills"), item => `
    <div class="planner-list-item">
      <input type="checkbox" ${item.paid ? "checked" : ""}
        onchange="toggleBill('${item.id}')">
      <span>${escapeHTML(item.name)} — ${Number(item.amount).toFixed(2)}</span>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteBill('${item.id}')">×</button>
    </div>
  `);
}

function renderBudget() {
  const transactions = getArray("transactions");

  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expenses = transactions
    .filter(item => item.type !== "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const budget = getNumber("monthlyBudget", 0);
  const remaining = budget - expenses;

  if ($("budgetIncome")) $("budgetIncome").textContent = income.toFixed(2);
  if ($("budgetExpenses")) $("budgetExpenses").textContent = expenses.toFixed(2);
  if ($("budgetRemaining")) $("budgetRemaining").textContent = remaining.toFixed(2);
  if ($("monthlyBudgetDisplay")) {
    $("monthlyBudgetDisplay").textContent = budget.toFixed(2);
  }

  renderList("transactionList", transactions, item => `
    <div class="planner-list-item">
      <span>${escapeHTML(item.label)}</span>
      <strong>${item.type === "income" ? "+" : "−"}${Number(item.amount).toFixed(2)}</strong>
      <small>${formatDate(item.date)}</small>
      <button class="danger" onclick="deleteTransaction('${item.id}')">×</button>
    </div>
  `);

  renderSavings();
  renderBills();
}

/* =========================================================
   24. JOURNAL
   ========================================================= */

function saveJournalEntry() {
  const text = inputValue("journalEntry");
  if (!text) return showToast("Write something in your journal ♡");

  const items = getArray("journalEntries");
  items.unshift({ id: uid(), text, date: todayKey() });
  save("journalEntries", items);

  clearInput("journalEntry");
  renderJournal();
  showToast("Journal entry saved ♡");
}

function deleteJournalEntry(id) {
  deleteFromList("journalEntries", id, renderJournal);
}

function renderJournal() {
  renderList("journalEntries", getArray("journalEntries"), item => `
    <div class="journal-entry">
      <small>${formatDate(item.date)}</small>
      <p>${escapeHTML(item.text)}</p>
      <button class="danger" onclick="deleteJournalEntry('${item.id}')">Delete</button>
    </div>
  `);

  renderList("gratitudeMemories", getArray("journalGratitude"), item => `
    <div class="planner-list-item">${escapeHTML(item.text)}</div>
  `);

  renderList("monthlyReflections", getArray("monthlyReflections"), item => `
    <div class="planner-list-item">
      <small>${escapeHTML(item.month)}</small>
      <p>${escapeHTML(item.text)}</p>
    </div>
  `);
}

function addJournalGratitude() {
  const text = inputValue("journalGratitude");
  if (!text) return showToast("Write something you're grateful for ♡");

  addToList("journalGratitude", text);
  clearInput("journalGratitude");
  renderJournal();
  showToast("Gratitude saved ♡");
}

function saveMonthlyReflection() {
  const text = inputValue("reflectionInput");
  if (!text) return showToast("Write your reflection first ♡");

  const month = new Date().toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  const items = getArray("monthlyReflections");
  items.unshift({ id: uid(), text, month });
  save("monthlyReflections", items);

  clearInput("reflectionInput");
  renderJournal();
  showToast("Monthly reflection saved ♡");
}

/* =========================================================
   25. LIFESTYLE
   ========================================================= */

function addRoutine() {
  const text = inputValue("routineInput");
  if (!text) return showToast("Add a routine first ♡");

  addToList("homeRoutines", text);
  clearInput("routineInput");
  renderLifestyle();
  showToast("Routine added ♡");
}

function addShoppingItem() {
  const text = inputValue("shoppingInput");
  if (!text) return showToast("Add a shopping item first ♡");

  addToList("shoppingList", text);
  clearInput("shoppingInput");
  renderLifestyle();
  showToast("Shopping item added ♡");
}

function addBucketItem() {
  const text = inputValue("bucketInput");
  if (!text) return showToast("Add a bucket-list idea first ♡");

  addToList("bucketList", text);
  clearInput("bucketInput");
  renderLifestyle();
  showToast("Added to your bucket list ✨");
}

function addVisionItem() {
  const text = inputValue("visionInput");
  if (!text) return showToast("Add a vision-board note first ♡");

  addToList("visionBoard", text);
  clearInput("visionInput");
  renderLifestyle();
  showToast("Vision-board note saved ♡");
}

function deleteLifestyleItem(key, id) {
  deleteFromList(key, id, renderLifestyle);
}

function renderLifestyle() {
  const sections = [
    ["homeRoutines", "homeRoutines"],
    ["shoppingList", "shoppingList"],
    ["bucketList", "bucketList"],
    ["visionBoard", "visionBoard"]
  ];

  sections.forEach(([container, key]) => {
    renderList(container, getArray(key), item => `
      <div class="planner-list-item">
        <span>${escapeHTML(item.text)}</span>
        <button class="danger"
          onclick="deleteLifestyleItem('${key}','${item.id}')">×</button>
      </div>
    `);
  });
}

/* =========================================================
   26. SETTINGS, NAME, THEMES AND LINKS
   ========================================================= */

function updatePlannerName() {
  const name = inputValue("bannerNameInput");
  if (!name) return;

  save("plannerName", name);
  const display = $("plannerNameDisplay");
  if (display) display.textContent = name;
}

function loadPlannerName() {
  const name = load("plannerName", "");
  if ($("bannerNameInput")) $("bannerNameInput").value = name;
  if ($("plannerNameDisplay") && name) {
    $("plannerNameDisplay").textContent = name;
  }
}

function addCustomLink() {
  const name = inputValue("customAppName");
  const url = inputValue("customAppUrl");

  if (!name || !url) return showToast("Enter a name and website address");

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return showToast("Please enter a valid website address");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return showToast("Only website links are supported");
  }

  const items = getArray("customLinks");
  items.push({ id: uid(), name, url: parsed.href });
  save("customLinks", items);

  clearInput("customAppName", "customAppUrl");
  renderCustomLinks();
  showToast("Link added ♡");
}

function deleteCustomLink(id) {
  deleteFromList("customLinks", id, renderCustomLinks);
}

function renderCustomLinks() {
  renderList("customLinksList", getArray("customLinks"), item => `
    <div class="planner-list-item">
      <a href="${escapeHTML(item.url)}" target="_blank" rel="noopener noreferrer">
        ${escapeHTML(item.name)}
      </a>
      <button class="danger" onclick="deleteCustomLink('${item.id}')">×</button>
    </div>
  `);
}

function addCustomSection() {
  const name = inputValue("customSectionName");
  const content = inputValue("customSectionContent");

  if (!name) return showToast("Give your section a name ♡");

  const items = getArray("customSections");
  items.push({ id: uid(), name, content });
  save("customSections", items);

  clearInput("customSectionName", "customSectionContent");
  renderCustomSections();
  showToast("Custom section created ♡");
}

function deleteCustomSection(id) {
  deleteFromList("customSections", id, renderCustomSections);
}

function renderCustomSections() {
  renderList("customSectionsList", getArray("customSections"), item => `
    <div class="planner-list-item">
      <div>
        <strong>${escapeHTML(item.name)}</strong>
        <p>${escapeHTML(item.content)}</p>
      </div>
      <button class="danger" onclick="deleteCustomSection('${item.id}')">×</button>
    </div>
  `);
}

function setTheme(theme) {
  const themes = {
    pink: ["#e9a9c0", "#cc7898", "#fff8fa"],
    lavender: ["#c5b3e8", "#927ab9", "#faf7ff"],
    peach: ["#f2b99f", "#d88e70", "#fff8f4"],
    cream: ["#d7c5a5", "#a88e68", "#fffdf7"]
  };

  if (!themes[theme]) return;

  document.documentElement.style.setProperty("--pink", themes[theme][0]);
  document.documentElement.style.setProperty("--pink-dark", themes[theme][1]);
  document.documentElement.style.setProperty("--pink-pale", themes[theme][2]);

  save("theme", theme);
  showToast("Theme updated ♡");
}

function applySavedTheme() {
  setTheme(load("theme", "pink"));
}

/* Wallpaper can be a colour value or a web image URL. */
function setWallpaper(value) {
  if (!value) return;

  if (/^#[0-9a-f]{3,8}$/i.test(value)) {
    document.body.style.background = value;
    save("wallpaper", value);
    return;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      return showToast("Wallpaper links must use HTTPS");
    }

    document.body.style.backgroundImage = `url("${url.href}")`;
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundAttachment = "fixed";
    save("wallpaper", url.href);
  } catch {
    showToast("Please enter a valid colour or HTTPS image link");
  }
}

function applyWallpaper() {
  const wallpaper = load("wallpaper", "");
  if (wallpaper) setWallpaper(wallpaper);
}

function resetBackdrop() {
  document.body.style.backgroundImage = "";
  document.body.style.backgroundColor = "";
  save("wallpaper", "");
  showToast("Wallpaper reset ♡");
}

function uploadGalleryBackdrop(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    return showToast("Please choose an image file");
  }

  if (file.size > 2 * 1024 * 1024) {
    return showToast("Choose an image smaller than 2 MB");
  }

  const reader = new FileReader();
  reader.onload = () => {
    document.body.style.backgroundImage = `url("${reader.result}")`;
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundAttachment = "fixed";
    try {
      localStorage.setItem(STORAGE_PREFIX + "wallpaperImage", reader.result);
      showToast("Wallpaper updated ♡");
    } catch {
      showToast("Image is too large to save in browser storage");
    }
  };
  reader.readAsDataURL(file);
}

/* =========================================================
   27. BACKUP AND RESTORE
   ========================================================= */

function exportBackup() {
  const data = {};

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      data[key] = localStorage.getItem(key);
    }
  }

  const backup = {
    app: "Productive",
    version: 1,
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
  link.click();

  URL.revokeObjectURL(url);
  showToast("Backup downloaded ♡");
}

function importBackup(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);

      if (!backup || backup.app !== "Productive" || !backup.data) {
        throw new Error("This does not look like a Productive backup.");
      }

      if (!confirm("Restore this backup? Existing matching data will be replaced.")) {
        event.target.value = "";
        return;
      }

      Object.entries(backup.data).forEach(([key, value]) => {
        if (key.startsWith(STORAGE_PREFIX) && typeof value === "string") {
          localStorage.setItem(key, value);
        }
      });

      showToast("Backup restored. Refreshing your planner ♡");
      setTimeout(() => location.reload(), 900);
    } catch (error) {
      showToast("That backup file could not be read.");
      console.error(error);
    }
  };

  reader.readAsText(file);
}


/* =========================================================
   28. AL-ARBA'IN AN-NAWAWIYYAH — FORTY HADITH
   Summaries are learning aids, not verbatim translations.
   Full Arabic and English text: Sunnah.com.
   ========================================================= */

const arbainHadith = [
  ["Actions are judged by intentions", "The value of actions is connected to the intentions behind them."],
  ["Islam, Iman and Ihsan", "The Hadith of Jibril explains the foundations of faith and excellence in worship."],
  ["The pillars of Islam", "Islam is built upon the testimony of faith, prayer, zakah, fasting and Hajj."],
  ["Creation and decree", "The Hadith describes stages of human creation and the importance of one's final deeds."],
  ["Rejecting religious innovations", "Deeds introduced into the religion without its approval are rejected."],
  ["The lawful and unlawful", "Clear lawful and unlawful matters exist, and doubtful matters should be treated carefully."],
  ["Sincere advice", "The religion is sincere devotion and counsel towards Allah, His Book, His Messenger and the Muslim community."],
  ["The sanctity of Muslim life", "The Hadith discusses the obligations and protections associated with entering Islam."],
  ["Follow what is commanded", "Avoid what is forbidden and fulfil commands according to one's ability."],
  ["Allah accepts what is good", "Goodness, lawful provision and sincere supplication are important."],
  ["Leave what makes you doubt", "Choose what brings certainty and peace rather than what causes doubt."],
  ["Leaving what does not concern you", "A person's Islam is perfected by leaving what does not concern them."],
  ["Love for your brother", "Faith includes wishing for others what you wish for yourself."],
  ["The sanctity of a Muslim", "A Muslim's life, property and honour are sacred."],
  ["Speak good or remain silent", "Belief is reflected in good speech, kindness to neighbours and hospitality."],
  ["Do not become angry", "The Prophet ﷺ repeatedly advised against anger."],
  ["Excellence in all things", "Allah has prescribed excellence and kindness in every matter."],
  ["Mindfulness of Allah", "Be mindful of Allah, avoid wrongdoing and follow bad deeds with good deeds."],
  ["Trust in Allah", "Ask Allah for help and remember that benefit and harm are ultimately in His control."],
  ["Modesty", "Modesty is an important quality connected with faith."],
  ["Remain steadfast", "Say that you believe in Allah, then remain upright and consistent."],
  ["The path to Paradise", "Fulfilling obligations and avoiding prohibitions are central to the path of Paradise."],
  ["Righteous deeds", "Good deeds include glorifying Allah, encouraging good and removing harm from the road."],
  ["Do not wrong one another", "Allah has forbidden oppression, and people should seek His guidance and forgiveness."],
  ["The value of charity", "Everyday acts of remembrance, kindness and justice can be charity."],
  ["Every joint has charity due", "Daily prayer, remembrance and good actions are forms of gratitude."],
  ["Righteousness and sin", "Righteousness brings reassurance, while sin troubles the heart."],
  ["Hold firmly to the Sunnah", "Hold to the Prophet's Sunnah and the rightly guided way."],
  ["The gates of goodness", "The Hadith describes actions that lead to goodness and protect from wrongdoing."],
  ["Respect Allah's limits", "Fulfil obligations, respect limits and avoid prohibitions."],
  ["Detachment from worldly things", "Do not become attached to worldly possessions; seek Allah's pleasure."],
  ["No harming or reciprocating harm", "Harm should not be inflicted or returned with harm."],
  ["Proof and responsibility", "Claims require evidence, and oaths have their proper place."],
  ["Changing wrong", "Wrongdoing should be addressed according to one's ability."],
  ["Do not envy one another", "Avoid envy, hatred, turning away and treating others unjustly."],
  ["Ways to draw near to Allah", "Allah loves the obligatory deeds and the voluntary deeds through which a servant draws nearer to Him."],
  ["Allah has written good and bad deeds", "Good intentions and actions are treated with Allah's mercy and justice."],
  ["The friends of Allah", "A servant draws near to Allah through obligations and voluntary worship."],
  ["Allah has pardoned mistakes", "Mistakes, forgetfulness and coercion are treated with Allah's mercy."],
  ["Be like a traveller", "Live in this world as a stranger or traveller, making good use of life and health."]
];

let arbainIndex = 0;

function renderArbain() {
  const card = $("arbainHadithCard");
  if (!card) return;

  const hadith = arbainHadith[arbainIndex];
  const number = arbainIndex + 1;

  const title = $("arbainTitle");
  const arabic = $("arbainArabic");
  const translation = $("arbainTranslation");
  const progress = $("arbainProgress");
  const previous = $("arbainPrevious");
  const next = $("arbainNext");

  if (title) title.textContent = `Hadith ${number} of 40 · ${hadith[0]}`;

  if (arabic) {
    arabic.textContent =
      "Open the verified Arabic text using the source link below.";
    arabic.dir = "rtl";
  }

  if (translation) {
    translation.textContent =
      hadith[1] +
      " This is a short learning summary, not the full hadith translation.";
  }

  if (progress) {
    progress.textContent = `Hadith ${number} of 40`;
  }

  if (previous) previous.disabled = arbainIndex === 0;
  if (next) next.disabled = arbainIndex === 39;

  const source = $("arbainSource");
  if (source) {
    source.href = "https://sunnah.com/nawawi40";
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    source.textContent = "Read the full Arabic and English collection ♡";
  }

  const notesInput = $("arbainNotes");
  if (notesInput) {
    notesInput.placeholder = `Your reflection on Hadith ${number}...`;
  }
}

function nextArbainHadith() {
  if (arbainIndex < 39) {
    arbainIndex++;
    renderArbain();
  }
}

function prevArbainHadith() {
  if (arbainIndex > 0) {
    arbainIndex--;
    renderArbain();
  }
}

function saveArbainNote() {
  const note = inputValue("arbainNotes");
  if (!note) return showToast("Write a reflection first ♡");

  const items = getArray("arbainNotes");
  items.unshift({
    id: uid(),
    hadith: arbainIndex + 1,
    title: arbainHadith[arbainIndex][0],
    note,
    date: todayKey()
  });

  save("arbainNotes", items);
  clearInput("arbainNotes");
  renderArbainNotes();
  showToast("Reflection saved ♡");
}

function renderArbainNotes() {
  renderList("arbainNotesList", getArray("arbainNotes"), item => `
    <div class="planner-list-item">
      <div>
        <strong>Hadith ${item.hadith}: ${escapeHTML(item.title || "")}</strong>
        <p>${escapeHTML(item.note)}</p>
        <small>${formatDate(item.date)}</small>
      </div>
      <button class="danger"
        onclick="deleteArbainNote('${item.id}')">×</button>
    </div>
  `);
}
/* =========================================================
   PRODUCTIVE 🌸 — HTML COMPATIBILITY & FEATURE FIXES
   Keeps existing planner storage and functions.
   ========================================================= */

/* 1. FIX MOOD BUTTONS */
function saveMood(mood) {
  if (!mood || typeof mood !== "string") {
    return showToast("Choose a mood first ♡");
  }

  const items = getArray("moodHistory");
  items.unshift({
    id: uid(),
    mood: mood,
    date: todayKey()
  });

  save("moodHistory", items);
  renderMood();
  renderHome();
  showToast("Mood saved ♡");
}

/* 2. FIX DHIKR PHRASE SELECTION */
function setDhikrPhrase(value) {
  const select = $("dhikrPhrase");
  const custom = inputValue("customDhikr");

  let phrase = value || select?.value || "SubhanAllah";

  if (phrase.toLowerCase() === "custom") {
    phrase = custom || load("deen_dhikrCustomPhrase", "");

    if (!phrase) {
      showToast("Write your custom Dhikr first ♡");
      return;
    }
  }

  save("deen_dhikrPhrase", phrase);
  renderDhikr();
  showToast("Dhikr selected ♡");
}

/* 3. FIX DHIKR TARGET SELECTION */
function setDhikrTarget(value) {
  const target = Number(value || $("dhikrTarget")?.value || 33);

  if (![33, 100, 500, 1000].includes(target)) {
    return showToast("Choose a valid Dhikr target ♡");
  }

  save("deen_dhikrTarget", target);
  renderDhikr();
  showToast("Your Dhikr target has been updated ♡");
}

/* 4. QIBLA DIRECTION AND COMPASS */
const PRODUCTIVE_KAABA = {
  latitude: 21.4225,
  longitude: 39.8262
};

let productiveQiblaBearing = null;
let productiveCompassHeading = null;
let productiveCompassStarted = false;

function calculateQiblaBearing(latitude, longitude) {
  const radians = degrees => degrees * Math.PI / 180;
  const degrees = radians => radians * 180 / Math.PI;

  const lat1 = radians(latitude);
  const lat2 = radians(PRODUCTIVE_KAABA.latitude);
  const longitudeDifference = radians(
    PRODUCTIVE_KAABA.longitude - longitude
  );

  const y = Math.sin(longitudeDifference);
  const x =
    Math.cos(lat1) * Math.tan(lat2) -
    Math.sin(lat1) * Math.cos(longitudeDifference);

  return (degrees(Math.atan2(y, x)) + 360) % 360;
}

function updateQiblaDisplay() {
  const needle = $("qiblaNeedle");
  const badge = $("qiblaDegBadge");
  const result = $("qiblaResult");

  if (productiveQiblaBearing === null) return;

  if (badge) {
    badge.textContent = Math.round(productiveQiblaBearing) + "°";
  }

  if (needle) {
    if (productiveCompassHeading !== null) {
      const rotation =
        productiveQiblaBearing - productiveCompassHeading;

      needle.style.transform = `rotate(${rotation}deg)`;
    } else {
      needle.style.transform =
        `rotate(${productiveQiblaBearing}deg)`;
    }
  }

  if (result) {
    result.textContent =
      productiveCompassHeading !== null
        ? "Compass connected ♡ Turn your phone until the needle points upwards."
        : "Qibla bearing from true north. Compass heading is unavailable, so rotate your phone using a compass.";
  }
}

function startProductiveCompass() {
  if (productiveCompassStarted) return;

  if (!("DeviceOrientationEvent" in window)) {
    showToast("This device does not support compass readings.");
    return;
  }

  const startListening = () => {
    const handleOrientation = event => {
      if (typeof event.webkitCompassHeading === "number") {
        productiveCompassHeading = event.webkitCompassHeading;
      } else if (event.absolute && typeof event.alpha === "number") {
        productiveCompassHeading = (360 - event.alpha) % 360;
      } else {
        return;
      }

      productiveCompassStarted = true;
      updateQiblaDisplay();
    };

    window.addEventListener(
      "deviceorientationabsolute",
      handleOrientation,
      true
    );

    window.addEventListener(
      "deviceorientation",
      handleOrientation,
      true
    );
  };

  if (
    typeof DeviceOrientationEvent.requestPermission === "function"
  ) {
    DeviceOrientationEvent.requestPermission()
      .then(permission => {
        if (permission === "granted") {
          startListening();
        } else {
          showToast("Compass permission was not granted.");
        }
      })
      .catch(() => {
        showToast("Could not access your compass.");
      });
  } else {
    startListening();
  }
}

function getProductiveLocation(callback) {
  if (!navigator.geolocation) {
    showToast("Location services are not available.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      callback(
        position.coords.latitude,
        position.coords.longitude
      );
    },
    error => {
      const messages = {
        1: "Please allow location access in your browser.",
        2: "Your location could not be determined.",
        3: "Location request timed out."
      };

      showToast(messages[error.code] || "Location unavailable.");
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 300000
    }
  );
}

function findQibla() {
  getProductiveLocation((latitude, longitude) => {
    productiveQiblaBearing =
      calculateQiblaBearing(latitude, longitude);

    updateQiblaDisplay();
    startProductiveCompass();

    showToast("Your Qibla direction has been calculated ♡");
  });
}

/* 5. LOCATION AND PRAYER TIMES */
async function detectSalahAndQibla() {
  getProductiveLocation(async (latitude, longitude) => {
    const locationLabel = $("locLabel");
    const prayerContainer = $("prayerTimes");

    productiveQiblaBearing =
      calculateQiblaBearing(latitude, longitude);

    updateQiblaDisplay();
    startProductiveCompass();

    if (locationLabel) {
      locationLabel.textContent =
        `Location detected: ${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
    }

    if (prayerContainer) {
      prayerContainer.textContent = "Loading prayer times ♡";
    }

    try {
      const now = new Date();

      const date =
        String(now.getDate()).padStart(2, "0") +
        "-" +
        String(now.getMonth() + 1).padStart(2, "0") +
        "-" +
        now.getFullYear();

      const url =
        `https://api.aladhan.com/v1/timings/${date}` +
        `?latitude=${latitude}&longitude=${longitude}&method=3`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Prayer times unavailable");
      }

      const data = await response.json();
      const timings = data.data.timings;

      const prayers = [
        ["Fajr", timings.Fajr],
        ["Sunrise", timings.Sunrise],
        ["Dhuhr", timings.Dhuhr],
        ["Asr", timings.Asr],
        ["Maghrib", timings.Maghrib],
        ["Isha", timings.Isha]
      ];

      if (prayerContainer) {
        prayerContainer.innerHTML = prayers.map(([name, time]) => `
          <div class="planner-list-item">
            <strong>${escapeHTML(name)}</strong>
            <span>${escapeHTML(time)}</span>
          </div>
        `).join("");
      }

      showToast("Prayer times updated ♡");
    } catch (error) {
      console.error(error);

      if (prayerContainer) {
        prayerContainer.textContent =
          "Prayer times could not be loaded. Please try again.";
      }
    }
  });
}

/* 6. FIX BACKUP RESTORE BUTTON */
function importBackup() {
  const fileInput = $("restoreFile") || $("backupFile");
  const file = fileInput?.files?.[0];

  if (!file) {
    showToast("Please choose your backup file first ♡");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);

      if (
        !backup ||
        backup.app !== "Productive" ||
        !backup.data
      ) {
        throw new Error("Invalid backup file");
      }

      if (!confirm("Restore this backup? Existing matching information will be replaced.")) {
        return;
      }

      Object.entries(backup.data).forEach(([key, value]) => {
        if (
          key.startsWith(STORAGE_PREFIX) &&
          typeof value === "string"
        ) {
          localStorage.setItem(key, value);
        }
      });

      showToast("Backup restored! Refreshing your planner ♡");

      setTimeout(() => location.reload(), 1000);

    } catch (error) {
      console.error(error);
      showToast("This backup file could not be restored.");
    }
  };

  reader.readAsText(file);
}

/* 7. KEEP THE RESTORE FILE INPUT CONNECTED */
document.addEventListener("DOMContentLoaded", () => {
  const restoreInput = $("restoreFile");

  if (restoreInput) {
    restoreInput.addEventListener("change", () => {
      if (restoreInput.files.length) {
        showToast("Backup file selected ♡");
      }
    });
  }

  renderDhikr();
  updateQiblaDisplay();
});

function deleteArbainNote(id) {
  deleteFromList("arbainNotes", id, renderArbainNotes);
}


/* =========================================================
   29. DEEN AND GENERAL RENDERING
   ========================================================= */

function renderDeen() {
  renderSalah();
  renderSadaqah();
  renderTahajjud();
  renderDuas();
  renderDeenGoals();
  renderQuranProgress();
  renderFasting();
  renderHadithNotes();
  renderDhikr();
  renderArbain();
  renderArbainNotes();
}

function renderEverything() {
  renderHome();
  renderGoals();
  renderTimetable();
  renderMeals();
  renderGratitude();
  loadMindset();
  renderMood();
  renderReminders();
  renderWater();
  renderCalendar();
  renderBigGoals();
  renderYearlyGoals();
  renderSubjects();
  renderStudySessions();
  renderFlashcards();
  renderExams();
  renderDeen();
  renderWorkouts();
  renderCheckins();
  renderHabits();
  renderSkincare();
  renderHealthNotes();
  renderPeriod();
  renderWeek();
  renderBudget();
  renderJournal();
  renderLifestyle();
  renderCustomLinks();
  renderCustomSections();
}

/* =========================================================
   30. STARTUP
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  renderEverything();

  loadPlannerName();
  applySavedTheme();
  applyWallpaper();

  const savedImage = localStorage.getItem(STORAGE_PREFIX + "wallpaperImage");
  if (savedImage) {
    document.body.style.backgroundImage = `url("${savedImage}")`;
    document.body.style.backgroundSize = "cover";
    document.body.style.backgroundAttachment = "fixed";
  }

  const date = $("todayDate");
  if (date) date.textContent = todayLabel();

  const nameInput = $("bannerNameInput");
  if (nameInput) {
    nameInput.addEventListener("input", updatePlannerName);
  }

  const customDhikr = $("customDhikr");
  if (customDhikr) {
    customDhikr.addEventListener("keydown", event => {
      if (event.key === "Enter") saveCustomDhikr();
    });
  }

  const importInput = $("backupFile");
  if (importInput) {
    importInput.addEventListener("change", importBackup);
  }

  const savedTab = load("lastTab", "home");
  switchTab(tabNames.includes(savedTab) ? savedTab : "home");

  updatePomodoroDisplay();
  renderDhikr();
});



/* ==========================================
   PRODUCTIVE 🌸 — FULL AL-ARBA'IN HADITH READER
   Loads the full Arabic and English Hadith texts.
   Add this block at the VERY BOTTOM of script.js.
========================================== */

(function () {
  "use strict";

  const ARABIC_URL =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json";

  const ENGLISH_URL =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-nawawi.json";

  const BOOKMARK_KEY = "productive_arbain_bookmarks";

  let hadithEntries = [];
  let currentHadith = 0;
  let loadingHadith = false;

  function getBookmarks() {
    try {
      return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "[]");
    } catch (error) {
      return [];
    }
  }

  function saveBookmarks(bookmarks) {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmarks));
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function getReader() {
    let reader = document.getElementById("arbainHadithCard");

    if (!reader) {
      reader = document.getElementById("arbainSection");
    }

    if (!reader) {
      reader = document.getElementById("arbaeenSection");
    }

    return reader;
  }

  function showMessage(message) {
    const reader = getReader();
    if (!reader) return;

    reader.replaceChildren(
      makeElement("p", "arbain-loading-message", message)
    );
  }

  function cleanText(value) {
    const temporary = document.createElement("div");
    temporary.innerHTML = String(value || "");
    return temporary.textContent.trim();
  }

  async function loadHadiths() {
    if (hadithEntries.length) return hadithEntries;
    if (loadingHadith) return [];

    loadingHadith = true;
    showMessage("Loading the full Hadith collection… ♡");

    try {
      const responses = await Promise.all([
        fetch(ARABIC_URL),
        fetch(ENGLISH_URL)
      ]);

      if (!responses[0].ok || !responses[1].ok) {
        throw new Error("The Hadith source could not be reached.");
      }

      const arabicData = await responses[0].json();
      const englishData = await responses[1].json();

      const arabicHadiths = arabicData.hadiths || [];
      const englishHadiths = englishData.hadiths || [];

      const englishByNumber = new Map(
        englishHadiths.map(item => [
          Number(item.hadithnumber),
          item
        ])
      );

      hadithEntries = arabicHadiths
        .map(arabic => {
          const number = Number(arabic.hadithnumber);
          const english = englishByNumber.get(number);

          if (!english || !arabic.text || !english.text) return null;

          return {
            number,
            arabic: cleanText(arabic.text),
            english: cleanText(english.text)
          };
        })
        .filter(Boolean);

      if (!hadithEntries.length) {
        throw new Error("No Hadith entries were returned.");
      }

      currentHadith = Math.min(
        currentHadith,
        hadithEntries.length - 1
      );

      return hadithEntries;

    } catch (error) {
      console.error("Hadith loading error:", error);

      showMessage(
        "The Hadith texts could not load. Please check your internet connection and try again. ♡"
      );

      return [];

    } finally {
      loadingHadith = false;
    }
  }

  function renderReader() {
    const reader = getReader();
    if (!reader || !hadithEntries.length) return;

    const hadith = hadithEntries[currentHadith];
    const bookmarks = getBookmarks();
    const isBookmarked = bookmarks.includes(hadith.number);

    reader.replaceChildren();

    const wrapper = makeElement("div", "arbain-reader-inner");

    const heading = makeElement(
      "p",
      "arbain-counter",
      `♡ Hadith ${hadith.number} of ${hadithEntries.length} ♡`
    );

    const progress = makeElement("div", "arbain-progress");
    const progressFill = makeElement("div", "arbain-progress-fill");

    progressFill.style.width =
      `${((currentHadith + 1) / hadithEntries.length) * 100}%`;

    progress.appendChild(progressFill);

    const arabicHeading = makeElement(
      "h3",
      "arbain-language-heading",
      "النص العربي · Arabic"
    );

    const arabicText = makeElement(
      "p",
      "arbain-arabic",
      hadith.arabic
    );

    arabicText.setAttribute("dir", "rtl");
    arabicText.setAttribute("lang", "ar");

    const englishHeading = makeElement(
      "h3",
      "arbain-language-heading",
      "English translation"
    );

    const englishText = makeElement(
      "p",
      "arbain-translation",
      hadith.english
    );

    const reference = makeElement(
      "p",
      "arbain-reference",
      `Al-Arba'in an-Nawawiyyah · Hadith ${hadith.number}`
    );

    const controls = makeElement("div", "arbain-controls");

    const previous = makeElement(
      "button",
      "coquette-button arbain-previous",
      "♡ Previous"
    );

    previous.type = "button";
    previous.disabled = currentHadith === 0;
    previous.addEventListener("click", () => {
      if (currentHadith > 0) {
        currentHadith--;
        renderReader();
      }
    });

    const next = makeElement(
      "button",
      "coquette-button arbain-next",
      "Next ♡"
    );

    next.type = "button";
    next.disabled = currentHadith === hadithEntries.length - 1;
    next.addEventListener("click", () => {
      if (currentHadith < hadithEntries.length - 1) {
        currentHadith++;
        renderReader();
      }
    });

    const bookmark = makeElement(
      "button",
      "coquette-button arbain-bookmark",
      isBookmarked ? "♥ Saved" : "♡ Save Hadith"
    );

    bookmark.type = "button";
    bookmark.addEventListener("click", () => {
      const updated = getBookmarks();

      if (updated.includes(hadith.number)) {
        saveBookmarks(
          updated.filter(number => number !== hadith.number)
        );
      } else {
        updated.push(hadith.number);
        saveBookmarks(updated);
      }

      renderReader();
    });

    controls.append(previous, next);

    wrapper.append(
      heading,
      progress,
      arabicHeading,
      arabicText,
      englishHeading,
      englishText,
      reference,
      controls,
      bookmark
    );

    reader.appendChild(wrapper);
  }

  window.renderArbain = async function () {
    const reader = getReader();

    if (!reader) {
      console.warn(
        "Hadith reader container not found. Expected #arbainHadithCard."
      );
      return;
    }

    if (!hadithEntries.length) {
      await loadHadiths();
    }

    if (hadithEntries.length) {
      renderReader();
    }
  };

  window.prevHadith = function () {
    if (currentHadith > 0) {
      currentHadith--;
      renderReader();
    }
  };

  window.nextHadith = function () {
    if (currentHadith < hadithEntries.length - 1) {
      currentHadith++;
      renderReader();
    }
  };

  // Load the real Hadith text when the page opens.
  window.renderArbain();

})();

window.openTab = function (tab) {
  const aliases = {
    settings: "sync",
    sync: "sync"
  };

  const name = aliases[tab] || tab;
  const allowed = [
    "home", "calendar", "daily", "goals", "study", "deen",
    "wellness", "week", "budget", "journal", "lifestyle", "sync"
  ];

  if (!allowed.includes(name)) return;

  const button = document.querySelector(
    `[data-tab="${tab}"]`
  );

  switchTab(name, button);
};

/* =========================================================
   PRODUCTIVE 🌸 — FINAL COMPATIBILITY AND REPAIR PATCH
   Add at the VERY END of script.js.
   Preserves existing localStorage data and planner features.
   ========================================================= */

"use strict";

/* ---------- NAVIGATION FIX ---------- */

window.openTab = function (tab) {
  const aliases = {
    settings: "settings",
    sync: "sync"
  };

  const name = aliases[tab] || tab;
  const target = document.getElementById("tab-" + name);

  if (!target) {
    console.warn("Productive: section not found:", name);
    return;
  }

  document.querySelectorAll(".tab-content").forEach(section => {
    section.classList.remove("active");
    section.style.display = "none";
  });

  target.style.display = "block";
  target.classList.add("active");

  document.querySelectorAll(
    ".bottom-nav button, #bottomNav button, nav.bottom-nav button"
  ).forEach(button => button.classList.remove("active"));

  const button = document.querySelector(
    `[data-tab="${tab}"], [onclick*="openTab('${tab}')"]`
  );

  if (button) button.classList.add("active");

  save("lastTab", name);

  if (name === "home") renderHome();
  if (name === "calendar") renderCalendar();
  if (name === "deen") renderDeen();
  if (name === "budget") renderBudget();
};

/* Support both old and new navigation button handlers. */
window.switchTab = switchTab;

/* ---------- CALENDAR FIX ---------- */

const originalRenderCalendar = renderCalendar;

renderCalendar = function () {
  const container = $("calendarApp");

  if (!container) {
    renderCalendarEvents();
    return;
  }

  const firstDay = new Date(calendarYear, calendarMonth, 1).getDay();
  const daysInMonth = new Date(
    calendarYear,
    calendarMonth + 1,
    0
  ).getDate();

  const monthName = new Date(calendarYear, calendarMonth)
    .toLocaleDateString(undefined, {
      month: "long",
      year: "numeric"
    });

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  let html = `
    <div class="calendar-heading">
      <button class="secondary" onclick="previousMonth()">‹</button>
      <strong>${escapeHTML(monthName)}</strong>
      <button class="secondary" onclick="nextMonth()">›</button>
    </div>
    <div class="calendar-grid">
      ${weekdays.map(day =>
        `<div class="calendar-day"><strong>${day}</strong></div>`
      ).join("")}
  `;

  for (let i = 0; i < firstDay; i++) {
    html += `<div class="calendar-day calendar-empty"></div>`;
  }

  const events = getArray("calendarEvents");

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = [
      calendarYear,
      String(calendarMonth + 1).padStart(2, "0"),
      String(day).padStart(2, "0")
    ].join("-");

    const hasEvent = events.some(item => item.date === dateKey);
    const isToday = dateKey === todayKey();

    html += `
      <button
        type="button"
        class="calendar-day ${isToday ? "today" : ""} ${hasEvent ? "has-event" : ""}"
        onclick="selectCalendarDate('${dateKey}')"
      >
        ${day}${hasEvent ? " ♡" : ""}
      </button>
    `;
  }

  html += "</div>";
  container.innerHTML = html;

  renderCalendarEvents();
};

/* ---------- MOOD COMPATIBILITY ---------- */

window.saveMood = function (mood) {
  if (typeof mood !== "string") {
    mood = inputValue("moodSelect", "dailyMood", "checkinMood");
  }

  if (!mood) {
    showToast("Choose your mood first ♡");
    return;
  }

  const items = getArray("moodHistory");
  items.unshift({
    id: uid(),
    mood,
    date: todayKey()
  });

  save("moodHistory", items);
  renderMood();
  renderHome();
  showToast("Mood saved ♡");
};

/* ---------- DHIKR COMPATIBILITY ---------- */

window.setDhikrPhrase = function (value) {
  const select = $("dhikrPhrase");
  const custom = inputValue("customDhikr");

  let phrase = value || select?.value || "SubhanAllah";

  if (phrase === "custom") {
    phrase = custom;
  }

  if (!phrase) {
    showToast("Write your custom Dhikr first ♡");
    return;
  }

  save("deen_dhikrPhrase", phrase);
  renderDhikr();
};

window.setDhikrTarget = function (value) {
  const target = Number(value || inputValue("dhikrTarget"));

  if (![33, 100, 500, 1000].includes(target)) {
    showToast("Choose a target of 33, 100, 500 or 1000");
    return;
  }

  save("deen_dhikrTarget", target);
  renderDhikr();
};

/* ---------- BACKUP AND RESTORE ---------- */

window.exportBackup = function () {
  const data = {};

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (key && key.startsWith(STORAGE_PREFIX)) {
      data[key] = localStorage.getItem(key);
    }
  }

  const backup = {
    app: "Productive",
    version: 1,
    exportedAt: new Date().toISOString(),
    data
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `productive-backup-${todayKey()}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Backup downloaded ♡");
};

window.importBackup = function (event) {
  const fileInput = event?.target
    ? event.target
    : $("restoreFile") || $("backupFile");

  const file = fileInput?.files?.[0];

  if (!file) {
    showToast("Please choose your backup file first ♡");
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const backup = JSON.parse(reader.result);

      if (
        !backup ||
        backup.app !== "Productive" ||
        !backup.data ||
        typeof backup.data !== "object"
      ) {
        throw new Error("Invalid Productive backup");
      }

      if (!confirm(
        "Restore this backup? Existing matching planner data will be replaced."
      )) {
        fileInput.value = "";
        return;
      }

      Object.entries(backup.data).forEach(([key, value]) => {
        if (
          key.startsWith(STORAGE_PREFIX) &&
          typeof value === "string"
        ) {
          localStorage.setItem(key, value);
        }
      });

      showToast("Backup restored. Refreshing your planner ♡");
      setTimeout(() => location.reload(), 900);
    } catch (error) {
      console.error("Backup restore failed:", error);
      showToast("This backup file could not be restored.");
    }
  };

  reader.onerror = () => showToast("Could not read the backup file.");
  reader.readAsText(file);
};

/* ---------- FULL HADITH READER ---------- */

(function () {
  const ARABIC_URL =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json";

  const ENGLISH_URL =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-nawawi.json";

  const BOOKMARK_KEY = "productive_arbain_bookmarks";

  let entries = [];
  let current = 0;
  let loading = false;

  function readerContainer() {
    return (
      $("arbainHadithCard") ||
      $("arbainSection") ||
      $("arbaeenSection")
    );
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;

    return node;
  }

  function bookmarks() {
    try {
      return JSON.parse(
        localStorage.getItem(BOOKMARK_KEY) || "[]"
      );
    } catch {
      return [];
    }
  }

  function saveBookmarks(items) {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(items));
  }

  function showMessage(message) {
    const container = readerContainer();
    if (!container) return;

    container.replaceChildren(
      element("p", "arbain-loading-message", message)
    );
  }

  async function loadHadiths() {
    if (entries.length || loading) return;

    loading = true;
    showMessage("Loading the full Hadith collection… ♡");

    try {
      const responses = await Promise.all([
        fetch(ARABIC_URL),
        fetch(ENGLISH_URL)
      ]);

      if (!responses.every(response => response.ok)) {
        throw new Error("Hadith sources could not be reached.");
      }

      const [arabicData, englishData] = await Promise.all(
        responses.map(response => response.json())
      );

      const arabicHadiths = arabicData.hadiths || [];
      const englishHadiths = englishData.hadiths || [];

      const englishByNumber = new Map(
        englishHadiths.map(item => [
          Number(item.hadithnumber),
          item
        ])
      );

      entries = arabicHadiths.map(arabic => {
        const number = Number(arabic.hadithnumber);
        const english = englishByNumber.get(number);

        if (!english || !arabic.text || !english.text) {
          return null;
        }

        return {
          number,
          arabic: arabic.text,
          english: english.text
        };
      }).filter(Boolean);

      if (!entries.length) {
        throw new Error("No Hadith entries were returned.");
      }

      current = Math.min(current, entries.length - 1);
      renderReader();
    } catch (error) {
      console.error("Hadith loading error:", error);
      showMessage(
        "The full Hadith text could not load. Please check your internet connection and try again. ♡"
      );
    } finally {
      loading = false;
    }
  }

  function renderReader() {
    const container = readerContainer();
    if (!container || !entries.length) return;

    const hadith = entries[current];
    const saved = bookmarks();
    const isSaved = saved.includes(hadith.number);

    const wrapper = element("div", "arbain-reader-inner");

    wrapper.appendChild(element(
      "p",
      "arbain-counter",
      `♡ Hadith ${current + 1} of ${entries.length} ♡`
    ));

    const progress = element("div", "arbain-progress");
    const fill = element("div", "arbain-progress-fill");

    fill.style.width =
      `${((current + 1) / entries.length) * 100}%`;

    progress.appendChild(fill);
    wrapper.appendChild(progress);

    wrapper.appendChild(element(
      "h3",
      "arbain-language-heading",
      "Arabic"
    ));

    const arabic = element("p", "arbain-arabic", hadith.arabic);
    arabic.dir = "rtl";
    arabic.lang = "ar";
    wrapper.appendChild(arabic);

    wrapper.appendChild(element(
      "h3",
      "arbain-language-heading",
      "English translation"
    ));

    wrapper.appendChild(element(
      "p",
      "arbain-translation",
      hadith.english
    ));

    wrapper.appendChild(element(
      "p",
      "arbain-reference",
      `Al-Arba'in an-Nawawiyyah · Hadith ${hadith.number}`
    ));

    const controls = element("div", "arbain-controls");

    const previous = element("button", "coquette-button", "♡ Previous");
    previous.type = "button";
    previous.disabled = current === 0;
    previous.addEventListener("click", () => {
      if (current > 0) {
        current--;
        renderReader();
      }
    });

    const next = element("button", "coquette-button", "Next ♡");
    next.type = "button";
    next.disabled = current >= entries.length - 1;
    next.addEventListener("click", () => {
      if (current < entries.length - 1) {
        current++;
        renderReader();
      }
    });

    controls.append(previous, next);
    wrapper.appendChild(controls);

    const bookmark = element(
      "button",
      "coquette-button arbain-bookmark",
      isSaved ? "♡ Saved" : "♡ Save Hadith"
    );

    bookmark.type = "button";
    bookmark.addEventListener("click", () => {
      const updated = bookmarks();

      if (updated.includes(hadith.number)) {
        saveBookmarks(
          updated.filter(number => number !== hadith.number)
        );
      } else {
        updated.push(hadith.number);
        saveBookmarks(updated);
      }

      renderReader();
    });

    wrapper.appendChild(bookmark);

    const source = element("a", "arbain-source", "Read the collection on Sunnah.com ♡");
    source.href = "https://sunnah.com/nawawi40";
    source.target = "_blank";
    source.rel = "noopener noreferrer";
    wrapper.appendChild(source);

    container.replaceChildren(wrapper);
  }

  window.renderArbain = async function () {
    if (!readerContainer()) return;

    if (!entries.length) {
      await loadHadiths();
    } else {
      renderReader();
    }
  };

  window.nextHadith = function () {
    if (current < entries.length - 1) {
      current++;
      renderReader();
    }
  };

  window.prevHadith = function () {
    if (current > 0) {
      current--;
      renderReader();
    }
  };

  window.nextArbainHadith = window.nextHadith;
  window.prevArbainHadith = window.prevHadith;

  document.addEventListener("DOMContentLoaded", () => {
    if (readerContainer()) window.renderArbain();
  });
})();

/* ---------- DEEN RENDERING ---------- */

window.renderDeen = function () {
  renderSalah();
  renderSadaqah();
  renderTahajjud();
  renderDuas();
  renderDeenGoals();
  renderQuranProgress();
  renderFasting();
  renderHadithNotes();
  renderDhikr();
  renderArbainNotes();

  if (window.renderArbain) {
    window.renderArbain();
  }
};

/* ---------- GLOBAL INLINE-HANDLER COMPATIBILITY ---------- */

[
  "addGoal", "toggleGoal", "deleteGoal",
  "addTimetable", "deleteTimetable",
  "addMeal", "deleteMeal",
  "addGratitude", "deleteGratitude",
  "saveMindset", "loadMindset", "addReminder",
  "toggleReminder", "deleteReminder", "shareWin",
  "addWater", "removeWater", "setWaterGoal",
  "startPomodoro", "pausePomodoro", "resetPomodoro", "setPomodoro",
  "previousMonth", "nextMonth", "selectCalendarDate",
  "addCalendarEvent", "deleteCalendarEvent",
  "addBigGoal", "toggleBigGoal", "deleteBigGoal",
  "addYearlyGoal", "deleteYearlyGoal",
  "addSubject", "deleteSubject", "addStudySession",
  "deleteStudySession", "addFlashcard", "deleteFlashcard",
  "addExam", "deleteExam",
  "toggleSalah", "addSadaqah", "deleteSadaqah",
  "addTahajjud", "addDua", "deleteDua",
  "addDeenGoal", "toggleDeenGoal", "deleteDeenGoal",
  "saveQuranProgress", "deleteQuranProgress",
  "addFast", "deleteFast", "addHadith", "deleteHadith",
  "countDhikr", "undoDhikr", "resetDhikr",
  "findQibla", "detectSalahAndQibla",
  "addWorkout", "deleteWorkout", "addCheckin",
  "addHabit", "deleteHabit", "addSkincare",
  "deleteSkincare", "addHealthNote", "deleteHealthNote",
  "savePeriod", "addWeekSlotCard", "deleteWeekTask",
  "saveWeeklyReflection", "saveBudget", "addTransaction",
  "deleteTransaction", "addSavingsGoal", "deleteSavingsGoal",
  "addBill", "toggleBill", "deleteBill",
  "saveJournalEntry", "deleteJournalEntry",
  "addJournalGratitude", "saveMonthlyReflection",
  "addRoutine", "addShoppingItem", "addBucketItem",
  "addVisionItem", "deleteLifestyleItem",
  "updatePlannerName", "addCustomLink", "deleteCustomLink",
  "addCustomSection", "deleteCustomSection",
  "setTheme", "setWallpaper", "applyWallpaper",
  "resetBackdrop", "uploadGalleryBackdrop",
  "exportBackup", "importBackup", "deleteArbainNote"
].forEach(name => {
  if (typeof window[name] !== "function" &&
      typeof globalThis[name] === "function") {
    window[name] = globalThis[name];
  }
});

/* ---------- STARTUP REPAIR ---------- */

document.addEventListener("DOMContentLoaded", () => {
  const savedTab = load("lastTab", "home");
  const settingsTab = document.getElementById("tab-settings");

  if (savedTab === "settings" && settingsTab) {
    window.openTab("settings");
  } else if (tabNames.includes(savedTab)) {
    switchTab(savedTab);
  } else {
    window.openTab("home");
  }

  renderEverything();
  renderWater();
  renderDhikr();
  updatePomodoroDisplay();
});
