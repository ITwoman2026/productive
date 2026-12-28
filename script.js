
/* Productive 🌸 — Planner JavaScript */
"use strict";

const $ = id => document.getElementById(id);
const load = (key, fallback = []) => {
  try {
    return JSON.parse(localStorage.getItem("productive_" + key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) =>
  localStorage.setItem("productive_" + key, JSON.stringify(value));

const state = {
  goals: load("goals"),
  timetable: load("timetable"),
  meals: load("meals"),
  gratitude: load("gratitude"),
  reminders: load("reminders"),
  mood: load("mood", {}),
  water: load("water", 0),
  waterGoal: load("waterGoal", 5),
  mindset: load("mindset", ""),
  pomoSeconds: 25 * 60,
  pomoRunning: false,
  pomoInterval: null
};

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]);
}

function addItem(list, key, value) {
  list.push(value);
  save(key, list);
}

function renderList(id, items, key, formatter) {
  const el = $(id);
  if (!el) return;
  el.innerHTML = items.map((item, index) =>
    `<div class="planner-card">${formatter(item)}
    <button type="button" onclick="removeItem('${key}', ${index})">✕</button></div>`
  ).join("");
}

function removeItem(key, index) {
  const list = load(key);
  list.splice(index, 1);
  save(key, list);
  renderAll();
}

/* Navigation */
function switchTab(name, button) {
  document.querySelectorAll(".tab").forEach(tab =>
    tab.classList.remove("active")
  );
  const target = $("tab-" + name);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(btn =>
    btn.classList.remove("active")
  );
  if (button) button.classList.add("active");
}

/* Daily goals */
function addStarGoal() {
  const text = prompt("What is your goal?");
  if (!text?.trim()) return;
  addItem(state.goals, "goals", { text: text.trim(), done: false });
  renderAll();
}

function toggleGoal(index) {
  state.goals[index].done = !state.goals[index].done;
  save("goals", state.goals);
  renderAll();
}

/* Timetable */
function addTimetableBlock() {
  const start = $("ttStart")?.value;
  const end = $("ttEnd")?.value;
  const task = $("ttTask")?.value.trim();
  if (!task) return alert("Please enter a task.");
  addItem(state.timetable, "timetable", { start, end, task });
  $("ttTask").value = "";
  renderAll();
}

/* Meals */
function addMealSlot() {
  const meal = prompt("Meal or snack:");
  if (!meal?.trim()) return;
  addItem(state.meals, "meals", meal.trim());
  renderAll();
}

/* Water tracker */
function renderWater() {
  const drops = $("waterDrops");
  if (!drops) return;
  drops.innerHTML = Array.from({ length: state.waterGoal }, (_, i) =>
    `<button type="button" class="btn-soft" aria-label="Water glass ${i + 1}"
    onclick="setWater(${i + 1})">${i < state.water ? "💧" : "○"}</button>`
  ).join("");
  if ($("waterCount"))
    $("waterCount").textContent = `${state.water}/${state.waterGoal}`;
}

function setWater(amount) {
  state.water = amount;
  save("water", state.water);
  renderWater();
}

function changeWaterGoal(change) {
  state.waterGoal = Math.max(1, Math.min(20, state.waterGoal + change));
  state.water = Math.min(state.water, state.waterGoal);
  save("waterGoal", state.waterGoal);
  save("water", state.water);
  renderWater();
}

/* Mindset and gratitude */
function updateTextField(key, value) {
  state[key] = value;
  save(key, value);
}

function addGratitudeSlot() {
  const text = prompt("What are you grateful for?");
  if (!text?.trim()) return;
  addItem(state.gratitude, "gratitude", text.trim());
  renderAll();
}

/* Mood */
function renderMood() {
  const el = $("moodRow");
  if (!el) return;
  const moods = ["😊", "😌", "🥰", "😐", "😔", "😣"];
  el.innerHTML = moods.map(mood =>
    `<button type="button" class="btn-soft"
    onclick="setMood('${mood}')">${mood}</button>`
  ).join("") + `<p>Today's mood: ${escapeHTML(state.mood.today || "Not selected")}</p>`;
}

function setMood(mood) {
  state.mood.today = mood;
  save("mood", state.mood);
  renderMood();
}

/* Focus timer */
function updatePomoDisplay() {
  const minutes = Math.floor(state.pomoSeconds / 60);
  const seconds = state.pomoSeconds % 60;
  if ($("pomoDisplay"))
    $("pomoDisplay").textContent =
      `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function togglePomo() {
  if (state.pomoRunning) {
    clearInterval(state.pomoInterval);
    state.pomoRunning = false;
    if ($("pomoStartBtn")) $("pomoStartBtn").textContent = "Start";
    return;
  }
  state.pomoRunning = true;
  if ($("pomoStartBtn")) $("pomoStartBtn").textContent = "Pause";
  state.pomoInterval = setInterval(() => {
    state.pomoSeconds--;
    updatePomoDisplay();
    if (state.pomoSeconds <= 0) {
      clearInterval(state.pomoInterval);
      state.pomoRunning = false;
      if ($("pomoStartBtn")) $("pomoStartBtn").textContent = "Start";
      alert("Timer finished! Well done 🌸");
    }
  }, 1000);
}

function setPomoMode(minutes, label) {
  clearInterval(state.pomoInterval);
  state.pomoRunning = false;
  state.pomoSeconds = minutes * 60;
  if ($("pomoModeLabel")) $("pomoModeLabel").textContent = label;
  if ($("pomoStartBtn")) $("pomoStartBtn").textContent = "Start";
  updatePomoDisplay();
}

function resetPomo() {
  const isBreak = $("pomoModeLabel")?.textContent.includes("Break");
  setPomoMode(isBreak ? 5 : 25, isBreak ? "5m Break" : "25m Focus");
}

/* Reminders */
function addReminder() {
  const time = $("remTime")?.value;
  const text = $("remText")?.value.trim();
  if (!text) return alert("Please enter a reminder.");
  addItem(state.reminders, "reminders", { time, text });
  $("remText").value = "";
  renderAll();
}

/* Share daily wins */
function shareTodaysWins() {
  const wins = state.goals.filter(goal => goal.done).map(goal => goal.text);
  const message = wins.length
    ? "Today's wins 🌸\n" + wins.join("\n")
    : "I'm working on my goals today 🌸";
  if (navigator.share) {
    navigator.share({ title: "Today's Wins", text: message }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(message)
      .then(() => alert("Today's wins copied!"));
  } else {
    prompt("Copy your wins:", message);
  }
}

/* Render daily sections */
function renderAll() {
  renderList("starGoalsList", state.goals, "goals", (goal, index) =>
    `<label><input type="checkbox" ${goal.done ? "checked" : ""}
    onchange="toggleGoal(${index})"> ${escapeHTML(goal.text)}</label>`
  );
  renderList("timetableList", state.timetable, "timetable", item =>
    `<strong>${escapeHTML(item.start || "")} – ${escapeHTML(item.end || "")}</strong>
    ${escapeHTML(item.task)}`
  );
  renderList("mealSlotsList", state.meals, "meals", item =>
    escapeHTML(item)
  );
  renderList("gratitudeList", state.gratitude, "gratitude", item =>
    `💗 ${escapeHTML(item)}`
  );
  renderList("reminderList", state.reminders, "reminders", item =>
    `⏰ ${escapeHTML(item.time || "")} ${escapeHTML(item.text)}`
  );
  renderWater();
  renderMood();
  updatePomoDisplay();
  if ($("mindsetInput")) $("mindsetInput").value = state.mindset;
  if ($("todayDate"))
    $("todayDate").textContent = new Date().toLocaleDateString(
      undefined, { weekday: "long", day: "numeric", month: "long" }
    );
}

/* Other planner controls — additional sections to be implemented next */
function addPrayerSlot() { alert("Prayer tracker will be added in the next update."); }
function detectSalahAndQibla() { alert("Location-based prayer times will be added in the next update."); }
function logSunnahSadaqah() { alert("Sadaqah tracker will be added in the next update."); }
function logMoneySadaqah() { alert("Sadaqah tracker will be added in the next update."); }
function toggleTahajjud() { save("tahajjud", $("tahajjudCheck")?.checked || false); }
function updateTahajjudTime(value) { save("tahajjudTime", value); }
function addDua() { alert("Dua list will be added in the next update."); }
function resetDhikr() { if ($("dhikrCount")) $("dhikrCount").textContent = "0"; }
function changeDhikrPhrase() {}
function tapDhikr() {
  const el = $("dhikrCount");
  if (el) el.textContent = Number(el.textContent) + 1;
}
function addDeenGoal() { alert("Deen goals will be added in the next update."); }
function updateQuran() {}
function logFast() { alert("Fasting tracker will be added in the next update."); }
function enableLiveCompass() { alert("Compass support will be added in the next update."); }
function addWorkout() { alert("Workout tracker will be added in the next update."); }
function updateCheckinNote(value) { save("checkinNote", value); }
function saveCheckinLog() { alert("Emotion check-in will be added in the next update."); }
function addSkin() { alert("Skincare tracker will be added in the next update."); }
function addHabit() { alert("Habit tracker will be added in the next update."); }
function updatePeriod() { alert("Cycle tracker will be added in the next update."); }
function updateHealth() { save("healthSleep", $("healthSleep")?.value || ""); save("healthSteps", $("healthSteps")?.value || ""); }
function addWeekSlotCard() { alert("Weekly planner will be added in the next update."); }
function openTxModal() { if ($("txModal")) $("txModal").classList.add("open"); }
function closeTxModal() { if ($("txModal")) $("txModal").classList.remove("open"); }
function saveTx() { alert("Budget tracker will be added in the next update."); }
function importBankCSV() { alert("Bank CSV import will be added in the next update."); }
function uploadGalleryBackdrop() { alert("Gallery backdrop will be added in the next update."); }
function resetBackdrop() { if ($("customWallpaper")) $("customWallpaper").style.backgroundImage = ""; }
function addCustomAppLink() { alert("Custom app links will be added in the next update."); }
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  save("theme", theme);
}
function createCustomSection() { alert("Custom cards will be added in the next update."); }
function downloadBackup() {
  const data = {};
  Object.keys(localStorage).filter(key => key.startsWith("productive_"))
    .forEach(key => data[key] = localStorage.getItem(key));
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "productive-backup.json";
  link.click();
  URL.revokeObjectURL(url);
}
function importBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      Object.entries(data).forEach(([key, value]) => {
        if (key.startsWith("productive_"))
          localStorage.setItem(key, value);
      });
      alert("Backup restored. The page will reload.");
      location.reload();
    } catch {
      alert("That backup file could not be read.");
    }
  };
  reader.readAsText(file);
}
function closeModal() {
  if ($("dayModal")) $("dayModal").classList.remove("open");
}

function renameActiveDaySlot() {}

function deleteActiveDaySlot() {}

function prevHadith() {}

function nextHadith() {}

/* Start the planner */
document.addEventListener("DOMContentLoaded", () => {
  renderAll();
  const theme = load("theme", "pink");
  document.documentElement.dataset.theme = theme;
});
