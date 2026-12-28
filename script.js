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


/* DEEN PLANNER — Saved trackers */

const deenLoad = key => load("deen_" + key);

function deenSave(key, value) {
  save("deen_" + key, value);
}

function deenList(id, key) {
  const el = $(id);
  if (!el) return;

  const items = deenLoad(key) || [];
  el.innerHTML = items.map((item, index) => `
    <div class="planner-card">
      ${escapeHTML(item.text)}
      ${item.amount ? " — £" + escapeHTML(item.amount) : ""}
      <button type="button" onclick="removeDeenItem('${key}', ${index})">✕</button>
    </div>
  `).join("");
}

function removeDeenItem(key, index) {
  const items = deenLoad(key) || [];
  items.splice(index, 1);
  deenSave(key, items);
  renderDeen();
}

function addDeenEntry(key, text, amount = "") {
  if (!text || !text.trim()) return;
  const items = deenLoad(key) || [];
  items.push({ text: text.trim(), amount });
  deenSave(key, items);
  renderDeen();
}

/* Salah tracker */

const salahNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function renderSalah() {
  const el = $("salahList");
  if (!el) return;

  const checked = deenLoad("salah") || {};

  el.innerHTML = salahNames.map(name => `
    <label>
      <input type="checkbox"
        ${checked[name] ? "checked" : ""}
        onchange="setSalah('${name}', this.checked)">
      ${name}
    </label>
  `).join("");
}

function setSalah(name, value) {
  const checked = deenLoad("salah") || {};
  checked[name] = value;
  deenSave("salah", checked);
}

/* Sadaqah */

function logSunnahSadaqah(deed) {
  addDeenEntry("sadaqah", deed);
}

function logMoneySadaqah() {
  const text = $("sadCause")?.value.trim();
  const amount = $("sadAmount")?.value;

  if (!text) return alert("Please enter your good deed.");

  addDeenEntry("sadaqah", text, amount || "");
  $("sadCause").value = "";
  $("sadAmount").value = "";
}

/* Tahajjud */

function toggleTahajjud() {
  deenSave("tahajjud", $("tahajjudCheck").checked);
}

function updateTahajjudTime(value) {
  deenSave("tahajjudTime", value);
}

/* Personal Duas */

function addDua() {
  const input = $("duaInput");
  if (!input?.value.trim()) return;

  addDeenEntry("duas", input.value);
  input.value = "";
}

/* Dhikr counter */

function changeDhikrPhrase(value) {
  deenSave("dhikrPhrase", value);
  deenSave("dhikrCount", 0);
  if ($("dhikrCount")) $("dhikrCount").textContent = "0";
}

function tapDhikr() {
  const count = Number(deenLoad("dhikrCount") || 0) + 1;
  deenSave("dhikrCount", count);
  if ($("dhikrCount")) $("dhikrCount").textContent = count;
}

function resetDhikr() {
  deenSave("dhikrCount", 0);
  if ($("dhikrCount")) $("dhikrCount").textContent = "0";
}

/* Deen goals */

function addDeenGoal() {
  const input = $("deenGoalInput");
  if (!input?.value.trim()) return;

  addDeenEntry("goals", input.value);
  input.value = "";
}

/* Quran progress */

function updateQuran() {
  const surah = $("quranSurah")?.value || "";
  const juz = Math.max(0, Math.min(30, Number($("quranJuz")?.value || 0)));

  deenSave("quran", { surah, juz });

  const fill = $("quranFill");
  if (fill) fill.style.width = (juz / 30 * 100) + "%";
}

/* Fasting tracker */

function logFast() {
  const category = $("fastCategory")?.value || "Fast";
  const note = $("fastLabel")?.value || "";

  addDeenEntry("fasts", category + (note ? " — " + note : ""));
  $("fastLabel").value = "";
}

function renderFasts() {
  const fasts = deenLoad("fasts") || [];

  if ($("fastSummary")) {
    $("fastSummary").textContent = "Fasts logged: " + fasts.length;
  }

  deenList("fastList", "fasts");
}

/* Hadith navigation */

let hadithIndex = 1;

function showHadith() {
  if ($("hadithNum")) {
    $("hadithNum").textContent = "Hadith " + hadithIndex + " of 40";
  }

  if ($("hadithText")) {
    $("hadithText").textContent =
      "Please add the verified Hadith text and translation for this entry.";
  }

  if ($("hadithRef")) {
    $("hadithRef").textContent = "Al-Nawawi's Forty Hadith";
  }
}

function prevHadith() {
  hadithIndex = hadithIndex <= 1 ? 40 : hadithIndex - 1;
  showHadith();
}

function nextHadith() {
  hadithIndex = hadithIndex >= 40 ? 1 : hadithIndex + 1;
  showHadith();
}

/* Location and compass */

function detectSalahAndQibla() {
  if (!navigator.geolocation) {
    return alert("Location services are not supported by this browser.");
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude.toFixed(3);
      const lon = position.coords.longitude.toFixed(3);

      if ($("locLabel")) {
        $("locLabel").textContent =
          "Location received: " + lat + ", " + lon +
          ". Prayer times still need a prayer-time service.";
      }
    },
    () => alert("Location permission was not granted.")
  );
}

function enableLiveCompass() {
  alert("Live compass requires a supported phone, compass sensor and permission. This feature is not connected yet.");
}

/* Render all saved Deen information */

function renderDeen() {
  renderSalah();
  deenList("sadaqahList", "sadaqah");
  deenList("duaList", "duas");
  deenList("deenGoalsList", "goals");
  renderFasts();

  if ($("sadaqahBadge")) {
    const count = (deenLoad("sadaqah") || []).length;
    $("sadaqahBadge").textContent = count + " deeds";
  }

  if ($("tahajjudCheck")) {
    $("tahajjudCheck").checked = !!deenLoad("tahajjud");
  }

  if ($("tahajjudTime")) {
    $("tahajjudTime").value = deenLoad("tahajjudTime") || "";
  }

  if ($("dhikrCount")) {
    $("dhikrCount").textContent = deenLoad("dhikrCount") || 0;
  }

  if ($("quranSurah")) {
    const quran = deenLoad("quran") || {};
    $("quranSurah").value = quran.surah || "";
    $("quranJuz").value = quran.juz || "";
    $("quranFill").style.width = ((quran.juz || 0) / 30 * 100) + "%";
  }

  showHadith();
}

/* Other planner controls — to be completed in later steps */

function addWorkout() { alert("We'll add this in the Wellness update."); }
function updateCheckinNote(value) { save("checkinNote", value); }
function saveCheckinLog() { alert("We'll add this in the Wellness update."); }
function addSkin() { alert("We'll add this in the Wellness update."); }
function addHabit() { alert("We'll add this in the Wellness update."); }
function updatePeriod() { alert("We'll add this in the Wellness update."); }
function updateHealth() {
  save("healthSleep", $("healthSleep")?.value || "");
  save("healthSteps", $("healthSteps")?.value || "");
}
function addWeekSlotCard() { alert("We'll add this in the Week update."); }
function openTxModal(type) {
  if ($("txModal")) $("txModal").classList.add("open");
  window.transactionType = type || "expense";
}
function closeTxModal() {
  if ($("txModal")) $("txModal").classList.remove("open");
}
function saveTx() { alert("We'll add this in the Budget update."); }
function importBankCSV() { alert("We'll add this in the Budget update."); }
function uploadGalleryBackdrop() { alert("We'll add this in the Sync update."); }
function resetBackdrop() {
  if ($("customWallpaper")) $("customWallpaper").style.backgroundImage = "";
}
function addCustomAppLink() { alert("We'll add this in the Sync update."); }
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  save("theme", theme);
}
function createCustomSection() { alert("We'll add this in the Sync update."); }

function downloadBackup() {
  const data = {};
  Object.keys(localStorage)
    .filter(key => key.startsWith("productive_"))
    .forEach(key => data[key] = localStorage.getItem(key));

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });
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
        if (key.startsWith("productive_")) {
          localStorage.setItem(key, value);
        }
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


/* Start the planner */
document.addEventListener("DOMContentLoaded", () => {
  renderAll();
  renderDeen();

  const theme = load("theme", "pink");
  document.documentElement.dataset.theme = theme;
});
