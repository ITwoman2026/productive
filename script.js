
/* Productive 🌸 — Complete Updated Planner JavaScript */
"use strict";

/* --------------------------------------------------
   STORAGE AND HELPERS
   All planner data stays in this browser on this device.
-------------------------------------------------- */

const $ = id => document.getElementById(id);

const load = (key, fallback = []) => {
  try {
    const value = localStorage.getItem("productive_" + key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
};

const save = (key, value) => {
  try {
    localStorage.setItem("productive_" + key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error("Could not save planner data:", error);
    alert("Your browser could not save this item. You may need to export a backup or use a smaller image.");
    return false;
  }
};

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
})[char]);

function todayKey() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function addItem(list, key, value) {
  list.push(value);
  save(key, list);
}

function promptEntry(question) {
  const answer = prompt(question);
  return answer && answer.trim() ? answer.trim() : "";
}

function renderList(id, items, key, formatter) {
  const el = $(id);
  if (!el) return;

  el.innerHTML = items.map((item, index) => `
    <div class="planner-card">
      ${formatter(item, index)}
      <button type="button"
        onclick="removeItem('${key}', ${index})"
        aria-label="Delete item">✕</button>
    </div>
  `).join("");
}

function removeItem(key, index) {
  const list = load(key);
  list.splice(index, 1);
  save(key, list);

  if (Object.prototype.hasOwnProperty.call(state, key)) {
    state[key] = list;
  }

  renderEverything();
}

/* --------------------------------------------------
   MAIN APP STATE
-------------------------------------------------- */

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

/* --------------------------------------------------
   NAVIGATION
-------------------------------------------------- */

function switchTab(name, button) {
  const tabs = [
    "daily",
    "deen",
    "wellness",
    "week",
    "budget",
    "sync"
  ];

  if (!tabs.includes(name)) return;

  tabs.forEach(tab => {
    const section = $("tab-" + tab);
    if (section) {
      section.classList.toggle("active", tab === name);
    }
  });

  document.querySelectorAll(".bottom-nav button").forEach(btn => {
    btn.classList.remove("active");
  });

  if (button) {
    button.classList.add("active");
  } else {
    const selectedButton = document.querySelector(
      `.bottom-nav button[onclick*="'${name}'"]`
    );

    if (selectedButton) selectedButton.classList.add("active");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* --------------------------------------------------
   DAILY GOALS
-------------------------------------------------- */

function addStarGoal() {
  const text = promptEntry("What is your goal?");
  if (!text) return;

  addItem(state.goals, "goals", { text, done: false });
  renderAll();
}

function toggleGoal(index) {
  if (!state.goals[index]) return;

  state.goals[index].done = !state.goals[index].done;
  save("goals", state.goals);
  renderAll();
}

/* --------------------------------------------------
   TIMETABLE
-------------------------------------------------- */

function addTimetableBlock() {
  const start = $("ttStart")?.value || "";
  const end = $("ttEnd")?.value || "";
  let task = $("ttTask")?.value.trim();

  if (!task) {
    task = promptEntry("What task would you like to add to your timetable?");
  }

  if (!task) return;

  addItem(state.timetable, "timetable", { start, end, task });

  if ($("ttTask")) $("ttTask").value = "";
  if ($("ttStart")) $("ttStart").value = "";
  if ($("ttEnd")) $("ttEnd").value = "";

  renderAll();
}

/* --------------------------------------------------
   MEALS
-------------------------------------------------- */

function addMealSlot() {
  const meal = promptEntry("Meal or snack:");
  if (!meal) return;

  addItem(state.meals, "meals", meal);
  renderAll();
}

/* --------------------------------------------------
   WATER TRACKER
-------------------------------------------------- */

function renderWater() {
  const drops = $("waterDrops");
  if (!drops) return;

  drops.innerHTML = Array.from(
    { length: state.waterGoal },
    (_, index) => `
      <button type="button" class="btn-soft"
        aria-label="Water glass ${index + 1}"
        onclick="setWater(${index + 1})">
        ${index < state.water ? "💧" : "○"}
      </button>
    `
  ).join("");

  if ($("waterCount")) {
    $("waterCount").textContent =
      `${state.water}/${state.waterGoal}`;
  }
}

function setWater(amount) {
  state.water = Math.min(amount, state.waterGoal);
  save("water", state.water);
  renderWater();
}

function changeWaterGoal(change) {
  state.waterGoal = Math.max(
    1,
    Math.min(20, state.waterGoal + change)
  );

  state.water = Math.min(state.water, state.waterGoal);

  save("waterGoal", state.waterGoal);
  save("water", state.water);
  renderWater();
}

/* --------------------------------------------------
   MINDSET AND GRATITUDE
-------------------------------------------------- */

function updateTextField(key, value) {
  state[key] = value;
  save(key, value);
}

function addGratitudeSlot() {
  const text = promptEntry("What are you grateful for?");
  if (!text) return;

  addItem(state.gratitude, "gratitude", text);
  renderAll();
}

/* --------------------------------------------------
   MOOD
-------------------------------------------------- */

function renderMood() {
  const el = $("moodRow");
  if (!el) return;

  const moods = ["😊", "😌", "🥰", "😐", "😔", "😣"];

  el.innerHTML = moods.map(mood => `
    <button type="button" class="btn-soft"
      aria-label="Choose mood ${mood}"
      onclick="setMood('${mood}')">${mood}</button>
  `).join("") + `
    <p>Today's mood: ${escapeHTML(state.mood.today || "Not selected")}</p>
  `;
}

function setMood(mood) {
  state.mood.today = mood;
  save("mood", state.mood);
  renderMood();
}

/* --------------------------------------------------
   FOCUS TIMER
-------------------------------------------------- */

function updatePomoDisplay() {
  const minutes = Math.floor(state.pomoSeconds / 60);
  const seconds = state.pomoSeconds % 60;

  if ($("pomoDisplay")) {
    $("pomoDisplay").textContent =
      `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
}

function togglePomo() {
  if (state.pomoRunning) {
    clearInterval(state.pomoInterval);
    state.pomoRunning = false;

    if ($("pomoStartBtn")) {
      $("pomoStartBtn").textContent = "Start";
    }
    return;
  }

  state.pomoRunning = true;

  if ($("pomoStartBtn")) {
    $("pomoStartBtn").textContent = "Pause";
  }

  state.pomoInterval = setInterval(() => {
    state.pomoSeconds--;
    updatePomoDisplay();

    if (state.pomoSeconds <= 0) {
      clearInterval(state.pomoInterval);
      state.pomoRunning = false;
      state.pomoSeconds = 0;

      if ($("pomoStartBtn")) {
        $("pomoStartBtn").textContent = "Start";
      }

      alert("Timer finished! Well done 🌸");
    }
  }, 1000);
}

function setPomoMode(minutes, label) {
  clearInterval(state.pomoInterval);
  state.pomoRunning = false;
  state.pomoSeconds = minutes * 60;

  if ($("pomoModeLabel")) {
    $("pomoModeLabel").textContent = label;
  }

  if ($("pomoStartBtn")) {
    $("pomoStartBtn").textContent = "Start";
  }

  updatePomoDisplay();
}

function resetPomo() {
  const isBreak = $("pomoModeLabel")?.textContent.includes("Break");
  setPomoMode(isBreak ? 5 : 25, isBreak ? "5m Break" : "25m Focus");
}

function startPomodoro() {
  togglePomo();
}

/* --------------------------------------------------
   REMINDERS
-------------------------------------------------- */

function addReminder() {
  const time = $("remTime")?.value || "";
  const text = $("remText")?.value.trim();

  if (!text) return alert("Please enter a reminder.");

  addItem(state.reminders, "reminders", { time, text });

  if ($("remText")) $("remText").value = "";
  renderAll();
}

/* --------------------------------------------------
   SHARE DAILY WINS
-------------------------------------------------- */

function shareTodaysWins() {
  const wins = state.goals
    .filter(goal => goal.done)
    .map(goal => goal.text);

  const message = wins.length
    ? "Today's wins 🌸\n" + wins.join("\n")
    : "I'm working on my goals today 🌸";

  if (navigator.share) {
    navigator.share({
      title: "Today's Wins",
      text: message
    }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(message)
      .then(() => alert("Today's wins copied!"))
      .catch(() => prompt("Copy your wins:", message));
  } else {
    prompt("Copy your wins:", message);
  }
}

/* --------------------------------------------------
   RENDER DAILY SECTIONS
-------------------------------------------------- */

function renderAll() {
  renderList("starGoalsList", state.goals, "goals", goal => `
    <label>
      <input type="checkbox" ${goal.done ? "checked" : ""}
        onchange="toggleGoal(${state.goals.indexOf(goal)})">
      ${escapeHTML(goal.text)}
    </label>
  `);

  renderList("timetableList", state.timetable, "timetable", item => `
    <strong>${escapeHTML(item.start)} – ${escapeHTML(item.end)}</strong>
    ${escapeHTML(item.task)}
  `);

  renderList("mealSlotsList", state.meals, "meals", item =>
    escapeHTML(item)
  );

  renderList("gratitudeList", state.gratitude, "gratitude", item =>
    `💗 ${escapeHTML(item)}`
  );

  renderList("reminderList", state.reminders, "reminders", item =>
    `⏰ ${escapeHTML(item.time)} ${escapeHTML(item.text)}`
  );

  renderWater();
  renderMood();
  updatePomoDisplay();

  if ($("mindsetInput")) {
    $("mindsetInput").value = state.mindset;
  }

  if ($("todayDate")) {
    $("todayDate").textContent = new Date().toLocaleDateString(
      undefined,
      { weekday: "long", day: "numeric", month: "long" }
    );
  }
}

/* --------------------------------------------------
   DEEN — GENERAL SAVED LISTS
-------------------------------------------------- */

const deenLoad = key => load("deen_" + key);

function deenSave(key, value) {
  save("deen_" + key, value);
}

function deenList(id, key) {
  const el = $(id);
  if (!el) return;

  const items = deenLoad(key) || [];

  el.innerHTML = items.map((item, index) => {
    const text = typeof item === "string" ? item : item.text;
    const amount = typeof item === "object" ? item.amount : "";

    return `
      <div class="planner-card">
        ${escapeHTML(text)}
        ${amount ? " — £" + escapeHTML(amount) : ""}
        <button type="button"
          onclick="removeDeenItem('${key}', ${index})">✕</button>
      </div>
    `;
  }).join("");
}

function removeDeenItem(key, index) {
  const items = deenLoad(key) || [];
  items.splice(index, 1);
  deenSave(key, items);
  renderDeen();
}

function addDeenEntry(key, text, amount = "") {
  if (!text || !String(text).trim()) return;

  const items = deenLoad(key) || [];
  items.push({ text: String(text).trim(), amount });

  deenSave(key, items);
  renderDeen();
}

/* --------------------------------------------------
   SALAH TRACKER
-------------------------------------------------- */

const salahNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

function renderSalah() {
  const el = $("salahList");
  if (!el) return;

  const checked = deenLoad("salah") || {};
  const extras = deenLoad("extraPrayers") || [];

  el.innerHTML = salahNames.map(name => `
    <label>
      <input type="checkbox"
        ${checked[name] ? "checked" : ""}
        onchange="setSalah('${name}', this.checked)">
      ${name}
    </label>
  `).join("") + extras.map((name, index) => `
    <label>
      <input type="checkbox"
        ${checked[name] ? "checked" : ""}
        onchange="setSalah(${JSON.stringify(name)}, this.checked)">
      ${escapeHTML(name)}
      <button type="button"
        onclick="removePrayerSlot(${index})">✕</button>
    </label>
  `).join("");
}

function setSalah(name, value) {
  const checked = deenLoad("salah") || {};
  checked[name] = value;
  deenSave("salah", checked);
}

function addPrayerSlot() {
  const name = promptEntry("Enter the name of an additional prayer:");
  if (!name) return;

  const extras = deenLoad("extraPrayers") || [];

  if (salahNames.includes(name) || extras.includes(name)) {
    return alert("That prayer is already listed.");
  }

  extras.push(name);
  deenSave("extraPrayers", extras);
  renderSalah();
}

function removePrayerSlot(index) {
  const extras = deenLoad("extraPrayers") || [];
  const name = extras[index];

  extras.splice(index, 1);
  deenSave("extraPrayers", extras);

  const checked = deenLoad("salah") || {};
  delete checked[name];
  deenSave("salah", checked);

  renderSalah();
}

/* --------------------------------------------------
   SADAQAH
-------------------------------------------------- */

function logSunnahSadaqah(deed) {
  addDeenEntry("sadaqah", deed);
}

function logMoneySadaqah() {
  const text = $("sadCause")?.value.trim();
  const amount = $("sadAmount")?.value || "";

  if (!text) return alert("Please enter your good deed.");

  if (amount && (!Number.isFinite(Number(amount)) || Number(amount) < 0)) {
    return alert("Please enter a valid amount.");
  }

  addDeenEntry("sadaqah", text, amount);

  if ($("sadCause")) $("sadCause").value = "";
  if ($("sadAmount")) $("sadAmount").value = "";
}

function addSadaqah() {
  logMoneySadaqah();
}

/* --------------------------------------------------
   TAHAJJUD
-------------------------------------------------- */

function toggleTahajjud() {
  deenSave("tahajjud", $("tahajjudCheck")?.checked || false);
}

function updateTahajjudTime(value) {
  deenSave("tahajjudTime", value);
}

/* --------------------------------------------------
   PERSONAL DUAS
-------------------------------------------------- */

function addDua() {
  const input = $("duaInput");
  if (!input?.value.trim()) return;

  addDeenEntry("duas", input.value);
  input.value = "";
}

/* --------------------------------------------------
   DHIKR COUNTER
-------------------------------------------------- */

function changeDhikrPhrase(value) {
  deenSave("dhikrPhrase", value);
  deenSave("dhikrCount", 0);

  if ($("dhikrCount")) {
    $("dhikrCount").textContent = "0";
  }
}

function tapDhikr() {
  const count = Number(deenLoad("dhikrCount") || 0) + 1;
  deenSave("dhikrCount", count);

  if ($("dhikrCount")) {
    $("dhikrCount").textContent = count;
  }
}

function incrementDhikr() {
  tapDhikr();
}

function resetDhikr() {
  deenSave("dhikrCount", 0);

  if ($("dhikrCount")) {
    $("dhikrCount").textContent = "0";
  }
}

/* --------------------------------------------------
   DEEN GOALS
-------------------------------------------------- */

function addDeenGoal() {
  const input = $("deenGoalInput");
  if (!input?.value.trim()) return;

  addDeenEntry("goals", input.value);
  input.value = "";
}

/* --------------------------------------------------
   QURAN PROGRESS
-------------------------------------------------- */

function updateQuran() {
  const surah = $("quranSurah")?.value || "";
  const juz = Math.max(
    0,
    Math.min(30, Number($("quranJuz")?.value || 0))
  );

  deenSave("quran", { surah, juz });

  const fill = $("quranFill");
  if (fill) {
    fill.style.width = (juz / 30 * 100) + "%";
  }
}

/* --------------------------------------------------
   FASTING TRACKER
-------------------------------------------------- */

function logFast() {
  const category = $("fastCategory")?.value || "Fast";
  const note = $("fastLabel")?.value.trim() || "";

  addDeenEntry("fasts", category + (note ? " — " + note : ""));

  if ($("fastLabel")) $("fastLabel").value = "";
}

function addFast() {
  logFast();
}

function renderFasts() {
  const fasts = deenLoad("fasts") || [];

  if ($("fastSummary")) {
    $("fastSummary").textContent = "Fasts logged: " + fasts.length;
  }

  deenList("fastList", "fasts");
}

/* --------------------------------------------------
   HADITH
-------------------------------------------------- */

let hadithIndex = 1;

const verifiedHadith = {
  1: {
    text: "Actions are judged by intentions, and every person will have what they intended. Whoever migrates for Allah and His Messenger, their migration is for Allah and His Messenger; and whoever migrates for worldly gain or to marry, their migration is for what they migrated for.",
    reference: "Narrated by Umar ibn al-Khattab (RA). Sahih al-Bukhari 1 and Sahih Muslim 1907. An-Nawawi's Forty Hadith, Hadith 1."
  }
};

function showHadith() {
  const hadith = verifiedHadith[hadithIndex];

  if ($("hadithNum")) {
    $("hadithNum").textContent = "Hadith " + hadithIndex + " of 40";
  }

  if ($("hadithText")) {
    $("hadithText").textContent = hadith
      ? hadith.text
      : "This Hadith has not yet been added. Please check back later.";
  }

  if ($("hadithRef")) {
    $("hadithRef").textContent = hadith
      ? hadith.reference
      : "An-Nawawi's Forty Hadith";
  }
}

function prevHadith() {
  if (hadithIndex <= 1) {
    return alert("You are already viewing the first Hadith.");
  }

  hadithIndex--;
  showHadith();
}

function nextHadith() {
  if (hadithIndex >= 40) {
    hadithIndex = 1;
  } else {
    hadithIndex++;
  }

  showHadith();
}

/* --------------------------------------------------
   LOCATION AND QIBLA
-------------------------------------------------- */

let qiblaBearing = null;
let compassEnabled = false;

function calculateQibla(lat, lon) {
  const kaabaLat = 21.4225 * Math.PI / 180;
  const kaabaLon = 39.8262 * Math.PI / 180;
  const userLat = lat * Math.PI / 180;
  const userLon = lon * Math.PI / 180;
  const difference = kaabaLon - userLon;

  const y = Math.sin(difference);
  const x = Math.cos(userLat) * Math.tan(kaabaLat) -
    Math.sin(userLat) * Math.cos(difference);

  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function detectSalahAndQibla() {
  if (!navigator.geolocation) {
    return alert("Location services are not supported by this browser.");
  }

  if ($("locLabel")) {
    $("locLabel").textContent = "Requesting your location…";
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      qiblaBearing = calculateQibla(lat, lon);

      if ($("locLabel")) {
        $("locLabel").textContent =
          `Location received: ${lat.toFixed(3)}, ${lon.toFixed(3)}.`;
      }

      if ($("qiblaDegBadge")) {
        $("qiblaDegBadge").textContent =
          Math.round(qiblaBearing) + "° from true north";
      }

      if ($("qiblaNeedle")) {
        $("qiblaNeedle").style.transform =
          `rotate(${qiblaBearing}deg)`;
      }
    },
    () => {
      if ($("locLabel")) {
        $("locLabel").textContent = "Location permission was not granted.";
      } else {
        alert("Location permission was not granted.");
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function handleCompassOrientation(event) {
  let heading = event.webkitCompassHeading;

  if (typeof heading !== "number" && typeof event.alpha === "number") {
    heading = 360 - event.alpha;
  }

  if (typeof heading !== "number" || qiblaBearing === null) return;

  const rotation = (qiblaBearing - heading + 360) % 360;

  if ($("qiblaNeedle")) {
    $("qiblaNeedle").style.transform = `rotate(${rotation}deg)`;
  }
}

async function enableLiveCompass() {
  if (qiblaBearing === null) {
    return alert("Please calculate your Qibla direction first.");
  }

  if (!("DeviceOrientationEvent" in window)) {
    return alert("This device does not support a live compass.");
  }

  try {
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      const permission = await DeviceOrientationEvent.requestPermission();

      if (permission !== "granted") {
        return alert("Compass permission was not granted.");
      }
    }

    if (!compassEnabled) {
      window.addEventListener("deviceorientation", handleCompassOrientation);
      compassEnabled = true;
    }

    alert("Live compass enabled. Hold your phone flat for the best result.");
  } catch {
    alert("Your device could not enable the live compass.");
  }
}

/* --------------------------------------------------
   RENDER DEEN
-------------------------------------------------- */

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

    if ($("quranJuz")) {
      $("quranJuz").value = quran.juz || "";
    }

    if ($("quranFill")) {
      $("quranFill").style.width =
        ((quran.juz || 0) / 30 * 100) + "%";
    }
  }

  showHadith();
}

/* --------------------------------------------------
   WELLNESS — WORKOUTS
-------------------------------------------------- */

function addWorkout() {
  const input = $("workName");
  const durationInput = $("workDur");

  const workout = input?.value.trim() ||
    promptEntry("What workout did you do?");

  if (!workout) return;

  const duration = durationInput?.value.trim() || "";

  if (duration && (!Number.isFinite(Number(duration)) || Number(duration) < 0)) {
    return alert("Please enter a valid workout duration.");
  }

  const items = load("wellness_workouts");
  items.push({
    text: workout,
    duration,
    date: todayKey()
  });

  save("wellness_workouts", items);

  if (input) input.value = "";
  if (durationInput) durationInput.value = "";

  renderWellness();
}

/* --------------------------------------------------
   WELLNESS — CHECK-INS
-------------------------------------------------- */

function saveCheckinLog() {
  const text = $("checkinNote")?.value.trim() ||
    $("checkinInput")?.value.trim() ||
    promptEntry("How are you feeling today?");

  if (!text) return;

  const items = load("wellness_checkins");
  items.push({ text, date: todayKey() });
  save("wellness_checkins", items);

  if ($("checkinNote")) $("checkinNote").value = "";
  if ($("checkinInput")) $("checkinInput").value = "";

  renderWellness();
}

function saveCheckin() {
  saveCheckinLog();
}

function updateCheckinNote(value) {
  save("checkinNote", value);
}

/* --------------------------------------------------
   WELLNESS — SKINCARE
-------------------------------------------------- */

function addSkin() {
  const timeInput = $("skinTime");
  const stepInput = $("skinStep");

  const step = stepInput?.value.trim() ||
    promptEntry("What skincare step or product did you use?");

  if (!step) return;

  const time = timeInput?.value || "";
  const text = time ? `${time}: ${step}` : step;

  const items = load("wellness_skincare");
  items.push({ text, date: todayKey() });
  save("wellness_skincare", items);

  if (stepInput) stepInput.value = "";
  renderWellness();
}

function addSkinStep() {
  addSkin();
}

/* --------------------------------------------------
   WELLNESS — HABITS
-------------------------------------------------- */

function addHabit() {
  const input = $("habitInput");
  const text = input?.value.trim() ||
    promptEntry("What habit would you like to track?");

  if (!text) return;

  const items = load("wellness_habits");
  items.push({ text, done: false });
  save("wellness_habits", items);

  if (input) input.value = "";
  renderWellness();
}

function toggleWellnessHabit(index, done) {
  const items = load("wellness_habits");
  if (!items[index]) return;

  items[index].done = done;
  save("wellness_habits", items);
  renderWellness();
}

function removeWellness(type, index) {
  const key = "wellness_" + type;
  const items = load(key);

  items.splice(index, 1);
  save(key, items);
  renderWellness();
}

/* --------------------------------------------------
   WELLNESS — PERIOD TRACKER
-------------------------------------------------- */

function updatePeriod() {
  const dateInput = $("periodStart");
  const cycleInput = $("cycleLen");

  const date = dateInput?.value;

  if (!date) {
    return alert("Please select the first day of your period.");
  }

  const startDate = new Date(date + "T00:00:00");

  if (Number.isNaN(startDate.getTime()) || date > todayKey()) {
    return alert("Please enter a valid date that is not in the future.");
  }

  const cycleLength = Number(cycleInput?.value || 28);

  if (!Number.isInteger(cycleLength) || cycleLength < 15 || cycleLength > 60) {
    return alert("Please enter a cycle length between 15 and 60 days.");
  }

  save("wellness_period_date", date);
  save("wellness_cycle_length", cycleLength);

  const today = new Date(todayKey() + "T00:00:00");
  const daysSince = Math.floor(
    (today - startDate) / (1000 * 60 * 60 * 24)
  );

  const cycleDay = (daysSince % cycleLength) + 1;
  const nextDate = new Date(startDate);
  nextDate.setDate(
    startDate.getDate() +
    (Math.floor(daysSince / cycleLength) + 1) * cycleLength
  );

  const nextPeriod = nextDate.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  if ($("cycleDayBadge")) {
    $("cycleDayBadge").textContent = "Cycle day " + cycleDay;
  }

  if ($("periodInfo")) {
    $("periodInfo").textContent =
      `Estimated next period: ${nextPeriod}. This is only a calendar estimate.`;
  }
}

/* --------------------------------------------------
   WELLNESS — HEALTH NOTES
-------------------------------------------------- */

function updateHealth() {
  const sleep = $("healthSleep")?.value || "";
  const steps = $("healthSteps")?.value || "";

  save("healthSleep", sleep);
  save("healthSteps", steps);

  alert("Your health notes have been saved on this device.");
}

function saveHealth() {
  updateHealth();
}

/* --------------------------------------------------
   RENDER WELLNESS
-------------------------------------------------- */

function renderWellness() {
  const workouts = load("wellness_workouts");
  const workoutList = $("workoutList");

  if (workoutList) {
    workoutList.innerHTML = workouts.map((item, index) => `
      <div class="planner-card">
        ${escapeHTML(item.text)}
        ${item.duration ? " — " + escapeHTML(item.duration) + " min" : ""}
        <small>${escapeHTML(item.date)}</small>
        <button type="button"
          onclick="removeWellness('workouts', ${index})">✕</button>
      </div>
    `).join("");
  }

  const checkins = load("wellness_checkins");
  const checkinList = $("checkinHistory") || $("checkinList");

  if (checkinList) {
    checkinList.innerHTML = checkins.map((item, index) => `
      <div class="planner-card">
        ${escapeHTML(item.text)}
        <small>${escapeHTML(item.date)}</small>
        <button type="button"
          onclick="removeWellness('checkins', ${index})">✕</button>
      </div>
    `).join("");
  }

  const skincare = load("wellness_skincare");
  const skinList = $("skinList");

  if (skinList) {
    skinList.innerHTML = skincare.map((item, index) => `
      <div class="planner-card">
        ${escapeHTML(item.text)}
        <small>${escapeHTML(item.date)}</small>
        <button type="button"
          onclick="removeWellness('skincare', ${index})">✕</button>
      </div>
    `).join("");
  }

  const habits = load("wellness_habits");
  const habitList = $("habitList");

  if (habitList) {
    habitList.innerHTML = habits.map((item, index) => `
      <div class="planner-card">
        <label>
          <input type="checkbox" ${item.done ? "checked" : ""}
            onchange="toggleWellnessHabit(${index}, this.checked)">
          ${escapeHTML(item.text)}
        </label>
        <button type="button"
          onclick="removeWellness('habits', ${index})">✕</button>
      </div>
    `).join("");
  }

  if ($("checkinNote")) {
    $("checkinNote").value = load("checkinNote", "");
  }

  if ($("periodStart")) {
    $("periodStart").value = load("wellness_period_date", "");
  }

  if ($("cycleLen")) {
    $("cycleLen").value = load("wellness_cycle_length", 28);
  }

  if ($("periodStart")?.value) {
    updatePeriod();
  }

  if ($("healthSleep")) {
    $("healthSleep").value = load("healthSleep", "");
  }

  if ($("healthSteps")) {
    $("healthSteps").value = load("healthSteps", "");
  }
}

/* --------------------------------------------------
   WEEK PLANNER
-------------------------------------------------- */

const weekDays = [
  "Monday", "Tuesday", "Wednesday",
  "Thursday", "Friday", "Saturday", "Sunday"
];

function addWeekSlotCard() {
  const day = prompt(
    "Which day? Monday, Tuesday, Wednesday, Thursday, Friday, Saturday or Sunday:"
  );

  if (!day) return;

  const cleanDay = weekDays.find(
    item => item.toLowerCase() === day.trim().toLowerCase()
  );

  if (!cleanDay) {
    return alert("Please enter a valid day of the week.");
  }

  addWeekTaskForDay(cleanDay);
}

function addWeekTaskForDay(day) {
  const task = promptEntry("What would you like to plan for " + day + "?");
  if (!task) return;

  const time = prompt("What time? (Optional)") || "";
  const items = load("week_slots");

  items.push({
    day,
    task,
    time,
    id: Date.now() + Math.random()
  });

  save("week_slots", items);
  renderWeek();
}

function renderWeek() {
  const grid = $("weekGrid");
  if (!grid) return;

  const items = load("week_slots");

  grid.innerHTML = weekDays.map(day => {
    const dayItems = items.filter(item => item.day === day);

    return `
      <div class="planner-card">
        <strong>${day}</strong>
        ${dayItems.map(item => `
          <div>
            ${escapeHTML(item.time)}
            ${escapeHTML(item.task)}
            <button type="button"
              onclick="deleteWeekSlot(${JSON.stringify(item.id)})">✕</button>
          </div>
        `).join("")}
        <button type="button" class="btn-soft"
          onclick="addWeekTaskForDay('${day}')">+ Add</button>
      </div>
    `;
  }).join("");
}

function deleteWeekSlot(id) {
  const items = load("week_slots").filter(
    item => String(item.id) !== String(id)
  );

  save("week_slots", items);
  renderWeek();
}

function renameActiveDaySlot() {
  const items = load("week_slots");
  if (!items.length) return alert("There are no weekly tasks yet.");

  const oldTask = prompt("Enter the task name you want to rename:");
  if (!oldTask) return;

  const item = items.find(entry => entry.task === oldTask);
  if (!item) return alert("Task not found.");

  const newTask = prompt("Enter the new task name:", item.task);
  if (!newTask?.trim()) return;

  item.task = newTask.trim();
  save("week_slots", items);
  renderWeek();
}

function deleteActiveDaySlot() {
  const items = load("week_slots");
  if (!items.length) return alert("There are no weekly tasks yet.");

  const task = prompt("Enter the exact task name you want to delete:");
  if (!task) return;

  const index = items.findIndex(item => item.task === task);
  if (index < 0) return alert("Task not found.");

  items.splice(index, 1);
  save("week_slots", items);
  renderWeek();
}

/* --------------------------------------------------
   BUDGET — TRANSACTIONS
-------------------------------------------------- */

function openTxModal(type) {
  window.transactionType = type || "expense";

  if ($("txModal")) {
    $("txModal").classList.add("open");
  }
}

function closeTxModal() {
  if ($("txModal")) {
    $("txModal").classList.remove("open");
  }
}

function saveTx() {
  const label = $("txLabel")?.value.trim() ||
    $("txName")?.value.trim();

  const amount = Number($("txAmount")?.value);

  if (!label) return alert("Please enter a description.");

  if (!Number.isFinite(amount) || amount <= 0) {
    return alert("Please enter an amount greater than zero.");
  }

  const type = window.transactionType ||
    $("txType")?.value ||
    "expense";

  const transactions = load("transactions");

  transactions.push({
    label,
    amount,
    type,
    date: todayKey()
  });

  save("transactions", transactions);

  if ($("txLabel")) $("txLabel").value = "";
  if ($("txName")) $("txName").value = "";
  if ($("txAmount")) $("txAmount").value = "";

  closeTxModal();
  renderBudget();
}

function addTransaction() {
  const selectedType = $("txType")?.value;
  if (selectedType) window.transactionType = selectedType;
  saveTx();
}

function deleteTransaction(index) {
  const transactions = load("transactions");
  transactions.splice(index, 1);
  save("transactions", transactions);
  renderBudget();
}

function setMonthlyBudget() {
  const current = load("monthlyBudget", 0);
  const amount = prompt(
    "Enter your monthly budget amount in pounds:",
    current || ""
  );

  if (amount === null) return;

  const number = Number(amount);

  if (!Number.isFinite(number) || number < 0) {
    return alert("Please enter a valid budget amount.");
  }

  save("monthlyBudget", number);
  renderBudget();
}

function renderBudget() {
  const transactions = load("transactions");

  const income = transactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const expenses = transactions
    .filter(item => item.type !== "income")
    .reduce((sum, item) => sum + Number(item.amount), 0);

  const balance = income - expenses;
  const budget = Number(load("monthlyBudget", 0));
  const remaining = budget - expenses;

  const percentage = budget > 0
    ? Math.min(100, Math.max(0, expenses / budget * 100))
    : 0;

  if ($("totalBalance")) {
    $("totalBalance").textContent = "£" + balance.toFixed(2);
  }

  if ($("budgetPct")) {
    $("budgetPct").textContent = Math.round(percentage) + "%";
  }

  if ($("budgetLeft")) {
    $("budgetLeft").textContent = budget > 0
      ? "£" + remaining.toFixed(2) + " left"
      : "Set a monthly budget to track spending";
  }

  const donut = $("budgetDonut");

  if (donut) {
    donut.style.background =
      `conic-gradient(#e99ab8 ${percentage}%, #f5e3eb ${percentage}% 100%)`;
  }

  const list = $("txList");

  if (list) {
    list.innerHTML = transactions.map((item, index) => `
      <div class="planner-card">
        <strong>${escapeHTML(item.label)}</strong>
        <span>${item.type === "income" ? "+" : "−"}£${Number(item.amount).toFixed(2)}</span>
        <small>${escapeHTML(item.date)}</small>
        <button type="button"
          onclick="deleteTransaction(${index})">✕</button>
      </div>
    `).join("");
  }
}

/* --------------------------------------------------
   BUDGET — CSV IMPORT
-------------------------------------------------- */

function parseCSVLine(line) {
  const result = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (char === '"' && line[i + 1] === '"' && insideQuotes) {
      value += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      result.push(value.trim());
      value = "";
    } else {
      value += char;
    }
  }

  result.push(value.trim());
  return result;
}

function importBankCSV(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const lines = String(reader.result)
        .split(/\r?\n/)
        .filter(line => line.trim());

      if (lines.length < 2) {
        alert("The CSV file appears to be empty.");
        return;
      }

      const headers = parseCSVLine(lines[0])
        .map(header => header.toLowerCase());

      const amountIndex = headers.findIndex(header =>
        /amount|value|paid|debit|credit/.test(header)
      );

      const descriptionIndex = headers.findIndex(header =>
        /description|details|merchant|name|reference/.test(header)
      );

      const dateIndex = headers.findIndex(header =>
        /date|time/.test(header)
      );

      const debitIndex = headers.findIndex(header =>
        /^debit$|debit amount/.test(header)
      );

      const creditIndex = headers.findIndex(header =>
        /^credit$|credit amount/.test(header)
      );

      if (amountIndex < 0 && debitIndex < 0 && creditIndex < 0) {
        alert("I couldn't find an amount, debit or credit column in this CSV.");
        return;
      }

      const transactions = load("transactions");
      let imported = 0;

      lines.slice(1).forEach(line => {
        const columns = parseCSVLine(line);

        let amount;
        let type;

        if (debitIndex >= 0 || creditIndex >= 0) {
          const debit = Number((columns[debitIndex] || "").replace(/[£$,]/g, ""));
          const credit = Number((columns[creditIndex] || "").replace(/[£$,]/g, ""));

          if (Number.isFinite(credit) && credit > 0) {
            amount = credit;
            type = "income";
          } else if (Number.isFinite(debit) && debit > 0) {
            amount = debit;
            type = "expense";
          } else {
            return;
          }
        } else {
          const rawAmount = (columns[amountIndex] || "")
            .replace(/[£$,]/g, "")
            .trim();

          const parsedAmount = Number(rawAmount);
          if (!Number.isFinite(parsedAmount) || parsedAmount === 0) return;

          amount = Math.abs(parsedAmount);
          type = parsedAmount > 0 ? "income" : "expense";
        }

        const label = descriptionIndex >= 0
          ? columns[descriptionIndex] || "Imported transaction"
          : "Imported transaction";

        const date = dateIndex >= 0 && columns[dateIndex]
          ? columns[dateIndex]
          : todayKey();

        transactions.push({ label, amount, type, date });
        imported++;
      });

      save("transactions", transactions);
      renderBudget();

      alert(
        imported +
        " transactions imported. Please check the amounts and income/expense categories."
      );
    } catch {
      alert("Sorry, that CSV file could not be read.");
    }

    if (event?.target) event.target.value = "";
  };

  reader.readAsText(file);
}

/* --------------------------------------------------
   SYNC — PLANNER NAME
-------------------------------------------------- */

function updatePlannerName(value) {
  const name = String(value || "");
  save("plannerName", name);

  if ($("bannerNameInput") && $("bannerNameInput").value !== name) {
    $("bannerNameInput").value = name;
  }

  if ($("customAppName") && $("customAppName").value !== name) {
    $("customAppName").value = name;
  }

  document.title = name.trim()
    ? name.trim() + " 🌸"
    : "Productive 🌸";
}

function saveBannerName() {
  updatePlannerName(
    $("bannerNameInput")?.value ||
    $("customAppName")?.value ||
    ""
  );
}

function loadPlannerName() {
  const name = load("plannerName", "");

  if ($("bannerNameInput")) $("bannerNameInput").value = name;
  if ($("customAppName")) $("customAppName").value = name;

  document.title = name.trim()
    ? name.trim() + " 🌸"
    : "Productive 🌸";
}

/* --------------------------------------------------
   SYNC — WALLPAPER
-------------------------------------------------- */

function uploadGalleryBackdrop(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please choose an image file.");
    event.target.value = "";
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    alert("Please choose an image smaller than 2 MB.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    const saved = save("wallpaper", reader.result);

    if (saved) applyWallpaper();
    event.target.value = "";
  };

  reader.readAsDataURL(file);
}

function applyWallpaper() {
  const image = load("wallpaper", "");
  const target = $("customWallpaper");

  if (target) {
    target.style.backgroundImage = image
      ? `url("${image}")`
      : "";

    target.style.backgroundSize = "cover";
    target.style.backgroundPosition = "center";
    target.style.backgroundRepeat = "no-repeat";
  }
}

function resetBackdrop() {
  localStorage.removeItem("productive_wallpaper");

  const target = $("customWallpaper");
  if (target) target.style.backgroundImage = "";
}

/* --------------------------------------------------
   SYNC — THEME
-------------------------------------------------- */

function setTheme(theme) {
  if (!["pink", "matcha", "lavender"].includes(theme)) return;

  document.documentElement.dataset.theme = theme;

  if (document.body) {
    document.body.dataset.theme = theme;
  }

  save("theme", theme);
}

function loadTheme() {
  setTheme(load("theme", "pink"));
}

/* --------------------------------------------------
   SYNC — CUSTOM APP LINKS
-------------------------------------------------- */

function addCustomAppLink() {
  const name = $("customAppTitle")?.value.trim();
  let url = $("customAppUrl")?.value.trim();

  if (!name || !url) {
    return alert("Please enter an app name and website address.");
  }

  if (!/^https?:\/\//i.test(url)) {
    url = "https://" + url;
  }

  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return alert("Please enter a valid website address.");
    }

    const links = load("customLinks");
    links.push({ name, url: parsed.href });
    save("customLinks", links);

    if ($("customAppTitle")) $("customAppTitle").value = "";
    if ($("customAppUrl")) $("customAppUrl").value = "";

    renderCustomLinks();
  } catch {
    alert("That website address doesn't look valid.");
  }
}

function renderCustomLinks() {
  const el = $("activeAppActions");
  if (!el) return;

  const links = load("customLinks");

  el.innerHTML = links.map((item, index) => `
    <div class="planner-card">
      <a href="${escapeHTML(item.url)}"
        target="_blank" rel="noopener noreferrer">
        ${escapeHTML(item.name)}
      </a>
      <button type="button"
        onclick="removeCustomLink(${index})">✕</button>
    </div>
  `).join("");
}

function removeCustomLink(index) {
  const links = load("customLinks");
  links.splice(index, 1);
  save("customLinks", links);
  renderCustomLinks();
}

/* --------------------------------------------------
   SYNC — CUSTOM SECTIONS
-------------------------------------------------- */

function createCustomSection() {
  const input = $("newSecTitle");
  const title = input?.value.trim();

  if (!title) {
    return alert("Please enter a card title.");
  }

  const sections = load("customSections");

  sections.push({
    title,
    text: "",
    id: Date.now()
  });

  save("customSections", sections);

  input.value = "";
  renderCustomSections();
}

function renderCustomSections() {
  const el = $("customUserSections") || $("customSections");
  if (!el) return;

  const sections = load("customSections");

  el.innerHTML = sections.map((section, index) => `
    <div class="planner-card">
      <strong>${escapeHTML(section.title)}</strong>
      <p>${escapeHTML(section.text || "Add your own notes here.")}</p>
      <button type="button"
        onclick="editCustomSection(${index})">Edit</button>
      <button type="button"
        onclick="removeCustomSection(${index})">✕</button>
    </div>
  `).join("");
}

function editCustomSection(index) {
  const sections = load("customSections");
  if (!sections[index]) return;

  const text = prompt(
    "Write your notes:",
    sections[index].text || ""
  );

  if (text === null) return;

  sections[index].text = text;
  save("customSections", sections);
  renderCustomSections();
}

function removeCustomSection(index) {
  const sections = load("customSections");
  sections.splice(index, 1);
  save("customSections", sections);
  renderCustomSections();
}

/* --------------------------------------------------
   BACKUP AND RESTORE
-------------------------------------------------- */

function downloadBackup() {
  const data = {};

  Object.keys(localStorage)
    .filter(key => key.startsWith("productive_"))
    .forEach(key => {
      data[key] = localStorage.getItem(key);
    });

  const blob = new Blob(
    [JSON.stringify(data, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "productive-backup.json";
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function importBackup(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);

      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid backup file.");
      }

      const entries = Object.entries(data);

      if (!entries.length) {
        throw new Error("The backup is empty.");
      }

      // Validate the complete backup before changing any saved data.
      entries.forEach(([key, value]) => {
        if (!key.startsWith("productive_")) {
          throw new Error("Unexpected backup entry.");
        }

        if (typeof value !== "string") {
          throw new Error("Invalid backup entry.");
        }

        JSON.parse(value);
      });

      entries.forEach(([key, value]) => {
        localStorage.setItem(key, value);
      });

      alert("Backup restored. Your planner will reload.");
      location.reload();
    } catch {
      alert("That backup file could not be read. Your existing planner data has not been intentionally cleared.");
    }

    if (event?.target) event.target.value = "";
  };

  reader.readAsText(file);
}

/* --------------------------------------------------
   MODAL
-------------------------------------------------- */

function closeModal() {
  if ($("dayModal")) {
    $("dayModal").classList.remove("open");
  }
}

/* --------------------------------------------------
   OPTIONAL YEARLY GOALS
-------------------------------------------------- */

function renderYearlyGoals() {
  const el = $("yearlyGoalsList");
  if (!el) return;

  const goals = load("yearlyGoals");

  el.innerHTML = goals.map((goal, index) => `
    <div class="planner-card">
      <label>
        <input type="checkbox" ${goal.done ? "checked" : ""}
          onchange="toggleYearlyGoal(${index}, this.checked)">
        ${escapeHTML(goal.text)}
      </label>
      <button type="button"
        onclick="removeYearlyGoal(${index})">✕</button>
    </div>
  `).join("");
}

function addYearlyGoal() {
  const text = promptEntry("What is one of your yearly goals?");
  if (!text) return;

  const goals = load("yearlyGoals");
  goals.push({ text, done: false });
  save("yearlyGoals", goals);
  renderYearlyGoals();
}

function toggleYearlyGoal(index, done) {
  const goals = load("yearlyGoals");
  if (!goals[index]) return;

  goals[index].done = done;
  save("yearlyGoals", goals);
  renderYearlyGoals();
}

function removeYearlyGoal(index) {
  const goals = load("yearlyGoals");
  goals.splice(index, 1);
  save("yearlyGoals", goals);
  renderYearlyGoals();
}

/* --------------------------------------------------
   RENDER EVERYTHING
-------------------------------------------------- */

function renderEverything() {
  renderAll();
  renderDeen();
  renderWellness();
  renderWeek();
  renderBudget();
  renderCustomLinks();
  renderCustomSections();
  renderYearlyGoals();
  applyWallpaper();
}

/* --------------------------------------------------
   START THE PLANNER
-------------------------------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  renderEverything();
  loadTheme();
  loadPlannerName();

  $("bannerNameInput")?.addEventListener("input", event => {
    updatePlannerName(event.target.value);
  });

  $("customAppName")?.addEventListener("input", event => {
    updatePlannerName(event.target.value);
  });

  // Open the Daily tab when the planner first loads.
  switchTab("daily");
});
