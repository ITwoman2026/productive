/* =========================================================
   PRODUCTIVE 🌸 — COMPLETE SCRIPT.JS
   Replacement script
   Preserves existing productive_ localStorage data.
   ========================================================= */

(() => {
  "use strict";

  /* =========================================================
     1. STORAGE
     ========================================================= */

  const PREFIX = "productive_";

  function load(key, fallback = null) {
    try {
      const value = localStorage.getItem(PREFIX + key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("Could not save:", key, error);
      return false;
    }
  }

  function remove(key) {
    localStorage.removeItem(PREFIX + key);
  }

  function getArray(key) {
    const value = load(key, []);
    return Array.isArray(value) ? value : [];
  }

  function getObject(key) {
    const value = load(key, {});
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function todayKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  function $$(selector, root = document) {
    return Array.from(root.querySelectorAll(selector));
  }

  function setText(selector, value) {
    const element = typeof selector === "string" ? $(selector) : selector;
    if (element) element.textContent = value ?? "";
  }

  function setHTML(selector, value) {
    const element = typeof selector === "string" ? $(selector) : selector;
    if (element) element.innerHTML = value ?? "";
  }

  function getValue(...selectors) {
    for (const selector of selectors) {
      const element = $(selector);
      if (element) return element.value;
    }
    return "";
  }

  function getNumber(...selectors) {
    const value = Number(getValue(...selectors));
    return Number.isFinite(value) ? value : 0;
  }

  function notify(message) {
    let toast = $("#productiveToast");

    if (!toast) {
      toast = document.createElement("div");
      toast.id = "productiveToast";
      toast.className = "productive-toast";
      Object.assign(toast.style, {
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: "99999",
        padding: "12px 20px",
        borderRadius: "12px",
        background: "#333",
        color: "#fff",
        fontSize: "14px",
        boxShadow: "0 4px 20px #0003",
        opacity: "0",
        transition: "opacity .2s"
      });
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.opacity = "1";

    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => {
      toast.style.opacity = "0";
    }, 2400);
  }

  function readInput(...selectors) {
    return getValue(...selectors).trim();
  }

  function firstExisting(selectors) {
    for (const selector of selectors) {
      const element = $(selector);
      if (element) return element;
    }
    return null;
  }

  /* =========================================================
     2. NAVIGATION AND TABS
     ========================================================= */

  const tabNames = [
    "home",
    "calendar",
    "daily",
    "goals",
    "study",
    "deen",
    "wellness",
    "week",
    "budget",
    "journal",
    "lifestyle",
    "settings",
    "sync"
  ];

  function normaliseTab(tab) {
    const aliases = {
      dashboard: "home",
      planner: "home",
      timetable: "daily",
      habits: "wellness",
      health: "wellness",
      finances: "budget",
      finance: "budget",
      notes: "journal",
      settings: "sync",
      backup: "sync"
    };

    return aliases[tab] || tab;
  }

  function findTabSection(tab) {
    const candidates = [
      `#tab-${tab}`,
      `#${tab}`,
      `[data-section="${tab}"]`,
      `[data-tab-content="${tab}"]`,
      `.${tab}-section`
    ];

    return firstExisting(candidates);
  }

  function switchTab(tab, button) {
    tab = normaliseTab(String(tab || "").replace(/^tab-/, ""));

    const section = findTabSection(tab);

    if (!section) {
      console.warn("Tab section not found:", tab);
      return false;
    }

    const sections = new Set();

    tabNames.forEach(name => {
      const item = findTabSection(name);
      if (item) sections.add(item);
    });

    $$("[data-tab-content], [data-section], .tab-content, .tab-section")
      .forEach(item => sections.add(item));

    sections.forEach(item => {
      item.classList.remove("active");
      item.classList.remove("show");
      item.hidden = true;
      item.style.display = "none";
    });

    section.hidden = false;
    section.style.display = "";
    section.classList.add("active");
    section.classList.add("show");

    $$("[data-tab], .nav-link, .tab-button, .sidebar-link").forEach(item => {
      item.classList.remove("active");
      item.setAttribute("aria-selected", "false");
    });

    const activeButton = button ||
      $(`[data-tab="${tab}"]`) ||
      $(`[onclick*="openTab('${tab}')"]`) ||
      $(`[onclick*='openTab("${tab}")']`);

    if (activeButton) {
      activeButton.classList.add("active");
      activeButton.setAttribute("aria-selected", "true");
    }

    save("lastTab", tab);

    if (tab === "home") renderHome();
    if (tab === "calendar") renderCalendar();
    if (tab === "daily") renderDaily();
    if (tab === "goals") renderGoals();
    if (tab === "study") renderStudy();
    if (tab === "deen") renderDeen();
    if (tab === "wellness") renderWellness();
    if (tab === "week") renderWeek();
    if (tab === "budget") renderBudget();
    if (tab === "journal") renderJournal();
    if (tab === "lifestyle") renderLifestyle();

    return true;
  }

  window.switchTab = switchTab;

  window.openTab = function (tab) {
    return switchTab(tab);
  };

  window.showTab = window.openTab;

  /* =========================================================
     3. DAILY PLANNER
     ========================================================= */

  function getTasks() {
    return getArray("tasks");
  }

  function saveTasks(tasks) {
    save("tasks", tasks);
    renderDaily();
    renderHome();
  }

  function addTask() {
    const input = firstExisting([
      "#taskInput",
      "#newTask",
      "#dailyTask",
      "[name='task']"
    ]);

    const title = input?.value.trim();

    if (!title) {
      notify("Please enter a task.");
      return;
    }

    const tasks = getTasks();

    tasks.push({
      id: uid(),
      title,
      text: title,
      date: todayKey(),
      completed: false,
      done: false,
      createdAt: new Date().toISOString()
    });

    saveTasks(tasks);
    input.value = "";
    notify("Task added!");
  }

  function toggleTask(id) {
    const tasks = getTasks();
    const task = tasks.find(item => String(item.id) === String(id));

    if (!task) return;

    task.completed = !task.completed;
    task.done = task.completed;

    saveTasks(tasks);
  }

  function deleteTask(id) {
    saveTasks(getTasks().filter(item => String(item.id) !== String(id)));
  }

  function renderDaily() {
    const tasks = getTasks();
    const todayTasks = tasks.filter(task =>
      !task.date || task.date === todayKey()
    );

    const containers = [
      "#taskList",
      "#dailyTaskList",
      "#tasksList",
      "#todayTasks"
    ];

    const html = todayTasks.map(task => {
      const completed = Boolean(task.completed || task.done);

      return `
        <div class="task-item ${completed ? "completed" : ""}" data-task-id="${escapeHTML(task.id)}">
          <label>
            <input type="checkbox"
              ${completed ? "checked" : ""}
              onchange="toggleTask('${escapeHTML(task.id)}')">
            <span>${escapeHTML(task.title || task.text)}</span>
          </label>
          <button type="button"
            onclick="deleteTask('${escapeHTML(task.id)}')"
            aria-label="Delete task">×</button>
        </div>
      `;
    }).join("");

    containers.forEach(selector => {
      const element = $(selector);
      if (element) element.innerHTML = html || "<p>No tasks yet. Add your first task!</p>";
    });

    setText("#taskCount", todayTasks.length);
    setText("#completedTaskCount",
      todayTasks.filter(task => task.completed || task.done).length
    );
  }

  window.addTask = addTask;
  window.toggleTask = toggleTask;
  window.deleteTask = deleteTask;

  /* =========================================================
     4. WATER TRACKER
     ========================================================= */

  function getWater() {
    const data = getObject("water");
    return data[todayKey()] || 0;
  }

  function setWater(amount) {
    const data = getObject("water");
    data[todayKey()] = Math.max(0, Number(amount) || 0);
    save("water", data);
    renderWater();
  }

  function addWater(amount = 1) {
    setWater(getWater() + Number(amount));
  }

  function removeWater(amount = 1) {
    setWater(getWater() - Number(amount));
  }

  function renderWater() {
    const amount = getWater();
    const target = Number(load("waterTarget", 8)) || 8;
    const percentage = Math.min(100, Math.round(amount / target * 100));

    setText("#waterCount", amount);
    setText("#waterProgressText", `${amount} / ${target} glasses`);

    const progress = firstExisting([
      "#waterProgress",
      "#waterBar",
      ".water-progress-fill"
    ]);

    if (progress) {
      progress.style.width = `${percentage}%`;
      progress.setAttribute("aria-valuenow", String(percentage));
    }

    const targetInput = $("#waterTarget");
    if (targetInput && document.activeElement !== targetInput) {
      targetInput.value = target;
    }
  }

  window.addWater = addWater;
  window.removeWater = removeWater;

  window.setWaterTarget = function (value) {
    const target = Number(value);
    if (!Number.isFinite(target) || target < 1) return;
    save("waterTarget", target);
    renderWater();
  };

  /* =========================================================
     5. POMODORO TIMER
     ========================================================= */

  let pomodoroInterval = null;
  let pomodoroRemaining = 25 * 60;
  let pomodoroRunning = false;
  let pomodoroMode = "focus";

  function updatePomodoroDisplay() {
    const minutes = Math.floor(pomodoroRemaining / 60);
    const seconds = pomodoroRemaining % 60;
    const display = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    setText("#pomodoroTimer", display);
    setText("#timerDisplay", display);
    setText("#pomodoroTime", display);

    const circle = firstExisting([
      "#pomodoroProgress",
      ".pomodoro-progress"
    ]);

    if (circle) {
      const total = pomodoroMode === "focus" ? 25 * 60 : 5 * 60;
      const percentage = Math.max(0, pomodoroRemaining / total * 100);
      circle.style.setProperty("--progress", `${percentage}%`);
    }
  }

  function startPomodoro() {
    if (pomodoroRunning) return;

    pomodoroRunning = true;

    pomodoroInterval = setInterval(() => {
      pomodoroRemaining--;

      if (pomodoroRemaining <= 0) {
        clearInterval(pomodoroInterval);
        pomodoroRunning = false;
        pomodoroRemaining = 0;
        updatePomodoroDisplay();
        notify("Timer finished!");
        return;
      }

      updatePomodoroDisplay();
    }, 1000);
  }

  function pausePomodoro() {
    clearInterval(pomodoroInterval);
    pomodoroRunning = false;
  }

  function resetPomodoro() {
    pausePomodoro();
    pomodoroRemaining = pomodoroMode === "focus" ? 25 * 60 : 5 * 60;
    updatePomodoroDisplay();
  }

  function setPomodoroMode(mode) {
    pausePomodoro();
    pomodoroMode = mode === "break" ? "break" : "focus";
    resetPomodoro();
  }

  window.startPomodoro = startPomodoro;
  window.pausePomodoro = pausePomodoro;
  window.resetPomodoro = resetPomodoro;
  window.setPomodoroMode = setPomodoroMode;
  window.updatePomodoroDisplay = updatePomodoroDisplay;

  /* =========================================================
     6. HOME DASHBOARD
     ========================================================= */

  function renderHome() {
    const tasks = getTasks();
    const todayTasks = tasks.filter(task =>
      !task.date || task.date === todayKey()
    );

    const completed = todayTasks.filter(task =>
      task.completed || task.done
    ).length;

    const percentage = todayTasks.length
      ? Math.round(completed / todayTasks.length * 100)
      : 0;

    setText("#todayDate", new Date().toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }));

    setText("#homeTaskCount", todayTasks.length);
    setText("#homeCompletedCount", completed);
    setText("#dailyProgress", `${percentage}%`);

    const progress = firstExisting([
      "#dailyProgressBar",
      "#homeProgressBar"
    ]);

    if (progress) progress.style.width = `${percentage}%`;

    renderWater();
  }

  /* =========================================================
     7. CALENDAR
     ========================================================= */

  let calendarDate = new Date();

  function getCalendarEvents() {
    return getArray("calendarEvents");
  }

  function renderCalendar() {
    const container = firstExisting([
      "#calendarGrid",
      "#calendar",
      ".calendar-grid"
    ]);

    if (!container) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const events = getCalendarEvents();
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = weekdays.map(day =>
      `<div class="calendar-day calendar-weekday"><strong>${day}</strong></div>`
    ).join("");

    for (let i = 0; i < firstDay; i++) {
      html += `<div class="calendar-day empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayEvents = events.filter(event => event.date === date);
      const isToday = date === todayKey();

      html += `
        <div class="calendar-day ${isToday ? "today" : ""}"
          data-date="${date}"
          onclick="selectCalendarDate('${date}')">
          <span>${day}</span>
          ${dayEvents.length ? `<small>${dayEvents.length} event${dayEvents.length > 1 ? "s" : ""}</small>` : ""}
        </div>
      `;
    }

    container.innerHTML = html;

    setText("#calendarMonth",
      calendarDate.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric"
      })
    );

    setText("#currentMonth",
      calendarDate.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric"
      })
    );
  }

  function changeCalendarMonth(amount) {
    calendarDate = new Date(
      calendarDate.getFullYear(),
      calendarDate.getMonth() + amount,
      1
    );
    renderCalendar();
  }

  function selectCalendarDate(date) {
    save("selectedCalendarDate", date);
    setText("#selectedCalendarDate", date);

    const input = firstExisting([
      "#eventDate",
      "#calendarEventDate"
    ]);

    if (input) input.value = date;

    renderCalendarEvents(date);
  }

  function addCalendarEvent() {
    const title = readInput("#eventTitle", "#calendarEventTitle", "#newEvent");
    const date = readInput("#eventDate", "#calendarEventDate") || todayKey();
    const time = readInput("#eventTime", "#calendarEventTime");
    const description = readInput("#eventDescription", "#calendarEventDescription");

    if (!title) {
      notify("Enter an event title.");
      return;
    }

    const events = getCalendarEvents();

    events.push({
      id: uid(),
      title,
      date,
      time,
      description
    });

    save("calendarEvents", events);

    ["#eventTitle", "#calendarEventTitle", "#newEvent",
      "#eventTime", "#calendarEventTime",
      "#eventDescription", "#calendarEventDescription"
    ].forEach(selector => {
      const element = $(selector);
      if (element) element.value = "";
    });

    renderCalendar();
    renderCalendarEvents(date);
    notify("Event added!");
  }

  function deleteCalendarEvent(id) {
    save("calendarEvents",
      getCalendarEvents().filter(event => String(event.id) !== String(id))
    );
    renderCalendar();
    renderCalendarEvents();
  }

  function renderCalendarEvents(date) {
    const container = firstExisting([
      "#calendarEvents",
      "#eventList",
      "#upcomingEvents"
    ]);

    if (!container) return;

    const selectedDate = date || load("selectedCalendarDate", todayKey());

    const events = getCalendarEvents()
      .filter(event => !selectedDate || event.date === selectedDate)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    container.innerHTML = events.map(event => `
      <div class="event-item">
        <div>
          <strong>${escapeHTML(event.title)}</strong>
          <small>${escapeHTML(event.date)} ${escapeHTML(event.time || "")}</small>
          <p>${escapeHTML(event.description || "")}</p>
        </div>
        <button onclick="deleteCalendarEvent('${escapeHTML(event.id)}')">×</button>
      </div>
    `).join("") || "<p>No events for this date.</p>";
  }

  window.renderCalendar = renderCalendar;
  window.changeCalendarMonth = changeCalendarMonth;
  window.previousMonth = () => changeCalendarMonth(-1);
  window.nextMonth = () => changeCalendarMonth(1);
  window.selectCalendarDate = selectCalendarDate;
  window.addCalendarEvent = addCalendarEvent;
  window.deleteCalendarEvent = deleteCalendarEvent;
  window.renderCalendarEvents = renderCalendarEvents;

  /* =========================================================
     8. GOALS
     ========================================================= */

  function getGoals() {
    return getArray("goals");
  }

  function addGoal() {
    const title = readInput("#goalInput", "#newGoal", "#goalTitle");
    const deadline = readInput("#goalDeadline");
    const category = readInput("#goalCategory");

    if (!title) {
      notify("Enter a goal first.");
      return;
    }

    const goals = getGoals();

    goals.push({
      id: uid(),
      title,
      deadline,
      category,
      completed: false,
      createdAt: todayKey()
    });

    save("goals", goals);

    ["#goalInput", "#newGoal", "#goalTitle", "#goalDeadline"]
      .forEach(selector => {
        const element = $(selector);
        if (element) element.value = "";
      });

    renderGoals();
    notify("Goal added!");
  }

  function toggleGoal(id) {
    const goals = getGoals();
    const goal = goals.find(item => String(item.id) === String(id));

    if (!goal) return;

    goal.completed = !goal.completed;
    save("goals", goals);
    renderGoals();
  }

  function deleteGoal(id) {
    save("goals",
      getGoals().filter(goal => String(goal.id) !== String(id))
    );
    renderGoals();
  }

  function renderGoals() {
    const container = firstExisting([
      "#goalsList",
      "#goalList",
      "#goalsContainer"
    ]);

    if (!container) return;

    const goals = getGoals();

    container.innerHTML = goals.map(goal => `
      <div class="goal-item ${goal.completed ? "completed" : ""}">
        <label>
          <input type="checkbox"
            ${goal.completed ? "checked" : ""}
            onchange="toggleGoal('${escapeHTML(goal.id)}')">
          <span>${escapeHTML(goal.title)}</span>
        </label>
        <small>${escapeHTML(goal.category || "")} ${escapeHTML(goal.deadline || "")}</small>
        <button onclick="deleteGoal('${escapeHTML(goal.id)}')">×</button>
      </div>
    `).join("") || "<p>No goals yet. Add a goal to get started.</p>";

    setText("#goalCount", goals.length);
    setText("#completedGoals",
      goals.filter(goal => goal.completed).length
    );
  }

  window.addGoal = addGoal;
  window.toggleGoal = toggleGoal;
  window.deleteGoal = deleteGoal;

  /* =========================================================
     9. STUDY PLANNER
     ========================================================= */

  function getSubjects() {
    return getArray("subjects");
  }

  function addSubject() {
    const name = readInput("#subjectInput", "#subjectName", "#newSubject");

    if (!name) {
      notify("Enter a subject name.");
      return;
    }

    const subjects = getSubjects();

    subjects.push({
      id: uid(),
      name,
      createdAt: todayKey()
    });

    save("subjects", subjects);
    renderStudy();

    ["#subjectInput", "#subjectName", "#newSubject"].forEach(selector => {
      const element = $(selector);
      if (element) element.value = "";
    });
  }

  function deleteSubject(id) {
    save("subjects",
      getSubjects().filter(subject => String(subject.id) !== String(id))
    );
    renderStudy();
  }

  function getStudySessions() {
    return getArray("studySessions");
  }

  function addStudySession() {
    const subject = readInput("#studySubject", "#studySessionSubject");
    const duration = Number(getValue("#studyDuration", "#sessionDuration")) || 0;
    const date = readInput("#studyDate") || todayKey();

    if (!subject) {
      notify("Choose or enter a subject.");
      return;
    }

    const sessions = getStudySessions();

    sessions.push({
      id: uid(),
      subject,
      duration,
      date
    });

    save("studySessions", sessions);
    renderStudy();
    notify("Study session saved!");
  }

  function deleteStudySession(id) {
    save("studySessions",
      getStudySessions().filter(session => String(session.id) !== String(id))
    );
    renderStudy();
  }

  function renderStudy() {
    const subjectContainer = firstExisting([
      "#subjectsList",
      "#subjectList"
    ]);

    if (subjectContainer) {
      subjectContainer.innerHTML = getSubjects().map(subject => `
        <div class="subject-item">
          <span>${escapeHTML(subject.name)}</span>
          <button onclick="deleteSubject('${escapeHTML(subject.id)}')">×</button>
        </div>
      `).join("") || "<p>No subjects added yet.</p>";
    }

    const sessionContainer = firstExisting([
      "#studySessions",
      "#studySessionList"
    ]);

    if (sessionContainer) {
      sessionContainer.innerHTML = getStudySessions()
        .slice()
        .reverse()
        .map(session => `
          <div class="study-session">
            <strong>${escapeHTML(session.subject)}</strong>
            <span>${escapeHTML(session.duration)} minutes</span>
            <small>${escapeHTML(session.date)}</small>
            <button onclick="deleteStudySession('${escapeHTML(session.id)}')">×</button>
          </div>
        `).join("") || "<p>No study sessions recorded.</p>";
    }

    const total = getStudySessions()
      .reduce((sum, session) => sum + (Number(session.duration) || 0), 0);

    setText("#studyTotalMinutes", total);
    setText("#studyTotalHours", (total / 60).toFixed(1));
  }

  window.addSubject = addSubject;
  window.deleteSubject = deleteSubject;
  window.addStudySession = addStudySession;
  window.deleteStudySession = deleteStudySession;

  /* =========================================================
     10. FLASHCARDS AND EXAMS
     ========================================================= */

  function getFlashcards() {
    return getArray("flashcards");
  }

  function addFlashcard() {
    const question = readInput("#flashcardQuestion", "#cardQuestion");
    const answer = readInput("#flashcardAnswer", "#cardAnswer");

    if (!question || !answer) {
      notify("Enter both a question and an answer.");
      return;
    }

    const cards = getFlashcards();
    cards.push({ id: uid(), question, answer });
    save("flashcards", cards);

    renderFlashcards();
    $("#flashcardQuestion").value = "";
    $("#flashcardAnswer").value = "";
  }

  function deleteFlashcard(id) {
    save("flashcards",
      getFlashcards().filter(card => String(card.id) !== String(id))
    );
    renderFlashcards();
  }

  function renderFlashcards() {
    const container = firstExisting([
      "#flashcardsList",
      "#flashcardList"
    ]);

    if (!container) return;

    container.innerHTML = getFlashcards().map(card => `
      <div class="flashcard">
        <strong>${escapeHTML(card.question)}</strong>
        <p>${escapeHTML(card.answer)}</p>
        <button onclick="deleteFlashcard('${escapeHTML(card.id)}')">Delete</button>
      </div>
    `).join("") || "<p>No flashcards yet.</p>";
  }

  function getExams() {
    return getArray("exams");
  }

  function addExam() {
    const title = readInput("#examTitle", "#examName");
    const date = readInput("#examDate");
    const subject = readInput("#examSubject");

    if (!title) {
      notify("Enter an exam name.");
      return;
    }

    const exams = getExams();
    exams.push({ id: uid(), title, date, subject });
    save("exams", exams);
    renderExams();
  }

  function deleteExam(id) {
    save("exams",
      getExams().filter(exam => String(exam.id) !== String(id))
    );
    renderExams();
  }

  function renderExams() {
    const container = firstExisting(["#examsList", "#examList"]);
    if (!container) return;

    container.innerHTML = getExams().map(exam => `
      <div class="exam-item">
        <strong>${escapeHTML(exam.title)}</strong>
        <span>${escapeHTML(exam.subject || "")}</span>
        <small>${escapeHTML(exam.date || "")}</small>
        <button onclick="deleteExam('${escapeHTML(exam.id)}')">×</button>
      </div>
    `).join("") || "<p>No exams added.</p>";
  }

  window.addFlashcard = addFlashcard;
  window.deleteFlashcard = deleteFlashcard;
  window.renderFlashcards = renderFlashcards;
  window.addExam = addExam;
  window.deleteExam = deleteExam;
  window.renderExams = renderExams;

  /* =========================================================
     11. DEEN — SALAH, DHIKR, DUAS, QURAN, FASTING
     ========================================================= */

  const salahNames = [
    "Fajr",
    "Dhuhr",
    "Asr",
    "Maghrib",
    "Isha"
  ];

  function getSalahData() {
    const data = getObject("salah");
    return data[todayKey()] || {};
  }

  function saveSalah(prayer, completed) {
    const data = getObject("salah");
    const today = data[todayKey()] || {};

    today[prayer] = Boolean(completed);
    data[todayKey()] = today;

    save("salah", data);
    renderSalah();
  }

  function renderSalah() {
    const data = getSalahData();
    const list = $("#salahList");

    if (list) {
      list.innerHTML = salahNames.map(prayer => {
        const done = Boolean(data[prayer]);
        return `
          <label class="salah-prayer-row ${done ? "completed" : ""}">
            <input id="salah-${prayer.toLowerCase()}" type="checkbox"
              ${done ? "checked" : ""}
              onchange="saveSalah('${prayer}', this.checked)">
            <span class="salah-prayer-name">${prayer}</span>
            <span class="salah-prayer-status">${done ? "Completed" : "Not completed"}</span>
          </label>
        `;
      }).join("");
    }

    salahNames.forEach(prayer => {
      const checkbox = firstExisting([
        `#salah-${prayer.toLowerCase()}`,
        `#${prayer.toLowerCase()}`,
        `[data-prayer="${prayer}"]`
      ]);

      if (checkbox && checkbox.type === "checkbox") {
        checkbox.checked = Boolean(data[prayer]);
      }

      const status = $(`[data-prayer-status="${prayer}"]`);
      if (status) status.textContent = data[prayer] ? "Completed" : "Not completed";
    });

    const completed = salahNames.filter(name => data[name]).length;
    setText("#salahProgress", `${completed}/5 prayers completed today`);
    setText("#prayerProgress", `${completed}/5`);

    const bar = firstExisting(["#salahProgressBar", "#prayerProgressBar"]);
    if (bar) bar.style.width = `${completed * 20}%`;
  }

  function getDhikr() {
    return getObject("dhikr");
  }

  function setDhikrPhrase(value) {
    const phrase = value || readInput("#dhikrPhrase", "#customDhikr");
    if (!phrase) return;

    const data = getDhikr();
    data.phrase = phrase;
    save("dhikr", data);

    renderDhikr();
  }

  function setDhikrTarget(value) {
    const target = Number(value || getValue("#dhikrTarget"));
    if (!Number.isFinite(target) || target < 1) return;

    const data = getDhikr();
    data.target = target;
    save("dhikr", data);

    renderDhikr();
  }

  function incrementDhikr() {
    const data = getDhikr();
    data.count = (Number(data.count) || 0) + 1;
    data.date = todayKey();

    if (data.date !== load("dhikrDate", todayKey())) {
      data.count = 1;
      save("dhikrDate", todayKey());
    }

    save("dhikr", data);
    renderDhikr();
  }

  function resetDhikr() {
    const data = getDhikr();
    data.count = 0;
    data.date = todayKey();
    save("dhikr", data);
    renderDhikr();
  }

  function renderDhikr() {
    const data = getDhikr();

    const count = data.date === todayKey()
      ? Number(data.count) || 0
      : 0;

    const target = Number(data.target) || 100;
    const phrase = data.phrase || "SubhanAllah";

    setText("#dhikrCount", count);
    setText("#dhikrPhraseDisplay", phrase);
    setText("#dhikrTargetDisplay", target);
    setText("#dhikrProgress", `${count}/${target}`);

    const progress = firstExisting([
      "#dhikrProgressBar",
      "#dhikrBar"
    ]);

    if (progress) {
      progress.style.width = `${Math.min(100, count / target * 100)}%`;
    }

    const phraseInput = $("#dhikrPhrase");
    if (phraseInput && document.activeElement !== phraseInput) {
      phraseInput.value = phrase;
    }

    const targetInput = $("#dhikrTarget");
    if (targetInput && document.activeElement !== targetInput) {
      targetInput.value = target;
    }
  }

  function getQuranProgress() {
    return getObject("quranProgress");
  }

  function saveQuranProgress() {
    const surah = readInput("#quranSurah", "#surahName");
    const pages = Number(getValue("#quranPages", "#pagesRead")) || 0;

    const progress = getQuranProgress();

    progress[todayKey()] = {
      surah,
      pages
    };

    save("quranProgress", progress);
    renderQuranProgress();
    notify("Quran progress saved.");
  }

  function renderQuranProgress() {
    const progress = getQuranProgress();
    const entries = Object.values(progress);

    const pages = entries.reduce(
      (sum, entry) => sum + (Number(entry.pages) || 0),
      0
    );

    setText("#quranTotalPages", pages);
    setText("#quranDays", entries.length);
  }

  function getFasting() {
    return getArray("fasting");
  }

  function addFastingDay() {
    const date = readInput("#fastingDate") || todayKey();
    const type = readInput("#fastingType") || "Voluntary";

    const fasting = getFasting();

    if (!fasting.some(item => item.date === date)) {
      fasting.push({ id: uid(), date, type });
      save("fasting", fasting);
    }

    renderFasting();
  }

  function deleteFastingDay(id) {
    save("fasting",
      getFasting().filter(item => String(item.id) !== String(id))
    );
    renderFasting();
  }

  function renderFasting() {
    const container = firstExisting(["#fastingList", "#fastingDays"]);
    if (!container) return;

    container.innerHTML = getFasting().map(item => `
      <div class="fasting-item">
        <span>${escapeHTML(item.date)}</span>
        <span>${escapeHTML(item.type)}</span>
        <button onclick="deleteFastingDay('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No fasting days recorded.</p>";
  }

  function getDuas() {
    return getArray("duas");
  }

  function addDua() {
    const title = readInput("#duaTitle");
    const text = readInput("#duaText");

    if (!title || !text) {
      notify("Enter a dua title and text.");
      return;
    }

    const duas = getDuas();
    duas.push({ id: uid(), title, text });
    save("duas", duas);
    renderDuas();
  }

  function deleteDua(id) {
    save("duas",
      getDuas().filter(dua => String(dua.id) !== String(id))
    );
    renderDuas();
  }

  function renderDuas() {
    const container = firstExisting(["#duasList", "#duaList"]);
    if (!container) return;

    container.innerHTML = getDuas().map(dua => `
      <article class="dua-item">
        <strong>${escapeHTML(dua.title)}</strong>
        <p>${escapeHTML(dua.text)}</p>
        <button onclick="deleteDua('${escapeHTML(dua.id)}')">Delete</button>
      </article>
    `).join("") || "<p>No personal duas saved yet.</p>";
  }

  /* =========================================================
     12. HADITH — AL-ARBA'IN AN-NAWAWI
     ========================================================= */

  const HADITH_ARABIC_URL =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json";

  const HADITH_ENGLISH_URL =
    "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-nawawi.json";

  const HADITH_BOOKMARK_KEY = "arbain_bookmarks";

  let arbainHadith = [];
  let arbainIndex = 0;
  let arbainLoaded = false;
  let arbainLoading = false;

  const hadithFallback = [
    {
      title: "Actions Are Judged by Intentions",
      summary: "Every action is judged according to the intention behind it."
    },
    {
      title: "Islam, Iman and Ihsan",
      summary: "The Hadith of Jibril explains the foundations of faith and excellence."
    },
    {
      title: "The Five Pillars",
      summary: "Islam is built upon five essential pillars."
    },
    {
      title: "Deeds and Innovation",
      summary: "Actions introduced into the religion without basis are rejected."
    },
    {
      title: "Halal and Haram",
      summary: "What is lawful is clear, and what is unlawful is clear."
    },
    {
      title: "Sincerity",
      summary: "Religion is sincere advice and sincere devotion."
    },
    {
      title: "Protecting the Muslim",
      summary: "A Muslim avoids harming others through speech or action."
    },
    {
      title: "The Sanctity of a Muslim",
      summary: "A person's life, property and honour must be respected."
    },
    {
      title: "Following What Is Right",
      summary: "Avoid what is forbidden and fulfil obligations."
    },
    {
      title: "Allah Is Pure",
      summary: "Allah accepts what is pure and good."
    },
    {
      title: "Avoiding Doubt",
      summary: "Leave what makes you doubtful for what does not."
    },
    {
      title: "Leaving What Does Not Concern You",
      summary: "A sign of good Islam is leaving what does not concern a person."
    },
    {
      title: "Loving for Others",
      summary: "Faith is perfected by wishing good for others."
    },
    {
      title: "The Sanctity of Blood",
      summary: "Human life is sacred and must be protected."
    },
    {
      title: "Good Speech and Hospitality",
      summary: "Speak good or remain silent, honour neighbours and guests."
    },
    {
      title: "Anger",
      summary: "True strength includes controlling anger."
    },
    {
      title: "Excellence in All Things",
      summary: "Allah has prescribed excellence in every action."
    },
    {
      title: "Good Character",
      summary: "Be mindful of Allah wherever you are and treat people well."
    },
    {
      title: "Be Mindful of Allah",
      summary: "Follow a bad deed with a good deed and maintain good character."
    },
    {
      title: "Modesty",
      summary: "Modesty is part of faith."
    },
    {
      title: "Steadfastness",
      summary: "Believe in Allah and remain steadfast."
    },
    {
      title: "The Path to Paradise",
      summary: "Fulfil obligations and avoid what Allah has prohibited."
    },
    {
      title: "Righteousness",
      summary: "Righteousness is good character, while sin troubles the heart."
    },
    {
      title: "The Removal of Harm",
      summary: "Do not cause harm or return harm."
    },
    {
      title: "Charity",
      summary: "Many everyday acts of goodness count as charity."
    },
    {
      title: "Justice",
      summary: "Every joint has a daily duty of charity."
    },
    {
      title: "Righteousness and Sin",
      summary: "Consult your heart about righteousness and avoid what troubles it."
    },
    {
      title: "Holding Firm to the Sunnah",
      summary: "Hold firmly to the prophetic way and avoid religious innovations."
    },
    {
      title: "The Doors of Goodness",
      summary: "Fasting, charity, prayer and remembrance are among the doors of goodness."
    },
    {
      title: "Allah's Limits",
      summary: "Allah has set limits and commands that should be respected."
    },
    {
      title: "Renouncing the World",
      summary: "Do not become attached to worldly competition."
    },
    {
      title: "No Harm",
      summary: "Avoid harming yourself and others."
    },
    {
      title: "Evidence and Claims",
      summary: "Claims require evidence, and oaths have their proper rules."
    },
    {
      title: "Changing Wrong",
      summary: "Respond to wrongdoing according to one's ability."
    },
    {
      title: "Brotherhood",
      summary: "Do not envy, hate, turn away from or wrong one another."
    },
    {
      title: "Helping Others",
      summary: "Allah helps those who help their fellow believers."
    },
    {
      title: "Good Deeds",
      summary: "Allah records intentions and rewards good deeds generously."
    },
    {
      title: "Drawing Near to Allah",
      summary: "A believer draws near to Allah through obligatory and voluntary worship."
    },
    {
      title: "Forgiveness",
      summary: "Allah forgives those who seek His forgiveness and turn to Him."
    },
    {
      title: "The World and the Hereafter",
      summary: "Live in this world with awareness of the lasting life to come."
    }
  ];

  function getHadithBookmarks() {
    return getArray(HADITH_BOOKMARK_KEY);
  }

  function hadithText(entry) {
    if (!entry) return "";
    return entry.text || entry.hadith || entry.body || entry.arabic || "";
  }

  function findHadithContainer() {
    return firstExisting([
      "#arbainHadithCard",
      "#arbainSection",
      "#arbaeenSection",
      "#hadithReader",
      "#hadithContent",
      "#fortyHadith",
      "#hadithContainer"
    ]);
  }

  function renderArbain() {
    const container = findHadithContainer();
    if (!container) return;

    const fallback = hadithFallback[arbainIndex] || hadithFallback[0];
    const entry = arbainHadith[arbainIndex];

    const arabic = entry
      ? hadithText(entry.arabicEntry)
      : "";

    const english = entry
      ? hadithText(entry.englishEntry)
      : "";

    const title = entry?.title || fallback.title;
    const summary = entry?.summary || fallback.summary;
    const bookmarks = getHadithBookmarks();
    const bookmarked = bookmarks.includes(arbainIndex + 1);

    container.innerHTML = `
      <div class="arbain-reader">
        <div class="arbain-header">
          <span>AL-ARBA'IN AN-NAWAWI</span>
          <span>Hadith ${arbainIndex + 1} of 40</span>
        </div>

        <div class="arbain-progress">
          <div style="width:${((arbainIndex + 1) / 40) * 100}%"></div>
        </div>

        <h3>${escapeHTML(title)}</h3>

        <div class="hadith-arabic" dir="rtl" lang="ar">
          ${arabic
            ? escapeHTML(arabic)
            : `<p>Arabic text is loading. Please check your internet connection.</p>`
          }
        </div>

        <div class="hadith-translation">
          <h4>English Translation</h4>
          <p>${english
            ? escapeHTML(english)
            : escapeHTML(summary)
          }</p>
        </div>

        ${entry?.summary ? `<p class="hadith-summary">${escapeHTML(summary)}</p>` : ""}

        <div class="arbain-controls">
          <button type="button"
            onclick="prevHadith()"
            ${arbainIndex === 0 ? "disabled" : ""}>
            Previous
          </button>

          <button type="button"
            onclick="toggleArbainBookmark()">
            ${bookmarked ? "★ Bookmarked" : "☆ Bookmark"}
          </button>

          <button type="button"
            onclick="nextHadith()"
            ${arbainIndex === 39 ? "disabled" : ""}>
            Next
          </button>
        </div>

        <small>Source: Al-Arba'in An-Nawawiyyah</small>
      </div>
    `;

    setText("#arbainProgress", `${arbainIndex + 1}/40`);
    setText("#hadithNumber", `${arbainIndex + 1}`);
  }

  function nextHadith() {
    if (arbainIndex < 39) {
      arbainIndex++;
      save("arbainIndex", arbainIndex);
      renderArbain();
    }
  }

  function prevHadith() {
    if (arbainIndex > 0) {
      arbainIndex--;
      save("arbainIndex", arbainIndex);
      renderArbain();
    }
  }

  function toggleArbainBookmark() {
    const bookmarks = getHadithBookmarks();
    const number = arbainIndex + 1;
    const index = bookmarks.indexOf(number);

    if (index >= 0) {
      bookmarks.splice(index, 1);
    } else {
      bookmarks.push(number);
    }

    save(HADITH_BOOKMARK_KEY, bookmarks);
    renderArbain();
    renderArbainNotes();
  }

  async function loadArbainHadith() {
    if (arbainLoading || arbainLoaded) return;

    arbainLoading = true;

    try {
      const [arabicResponse, englishResponse] = await Promise.all([
        fetch(HADITH_ARABIC_URL),
        fetch(HADITH_ENGLISH_URL)
      ]);

      if (!arabicResponse.ok || !englishResponse.ok) {
        throw new Error("Hadith source could not be reached.");
      }

      const [arabicData, englishData] = await Promise.all([
        arabicResponse.json(),
        englishResponse.json()
      ]);

      const arabicItems = arabicData.hadiths || [];
      const englishItems = englishData.hadiths || [];

      arbainHadith = hadithFallback.map((fallback, index) => {
        const number = index + 1;

        const arabicEntry = arabicItems.find(item =>
          Number(item.hadithnumber) === number
        ) || arabicItems[index];

        const englishEntry = englishItems.find(item =>
          Number(item.hadithnumber) === number
        ) || englishItems[index];

        return {
          title: fallback.title,
          summary: fallback.summary,
          arabicEntry,
          englishEntry
        };
      });

      arbainLoaded = true;
      renderArbain();
    } catch (error) {
      console.warn("Could not load full Hadith text:", error);
      // Keep an English meaning visible when the remote source is unavailable.
      arbainHadith = hadithFallback.map(item => ({
        title: item.title,
        summary: item.summary,
        englishEntry: { text: item.summary },
        arabicEntry: null
      }));
      renderArbain();
    } finally {
      arbainLoading = false;
    }
  }

  function renderArbainNotes() {
    const container = firstExisting([
      "#arbainNotes",
      "#hadithBookmarks",
      "#arbainBookmarks"
    ]);

    if (!container) return;

    const bookmarks = getHadithBookmarks();

    container.innerHTML = bookmarks.map(number => `
      <div class="hadith-bookmark">
        <span>Hadith ${number}</span>
        <button onclick="goToHadith(${number})">Read</button>
        <button onclick="deleteArbainNote(${number})">Remove</button>
      </div>
    `).join("") || "<p>No bookmarked Hadith yet.</p>";
  }

  function goToHadith(number) {
    const index = Math.max(0, Math.min(39, Number(number) - 1));
    arbainIndex = index;
    save("arbainIndex", arbainIndex);
    renderArbain();
  }

  function deleteArbainNote(number) {
    save(HADITH_BOOKMARK_KEY,
      getHadithBookmarks().filter(item => Number(item) !== Number(number))
    );
    renderArbainNotes();
    renderArbain();
  }

  function saveArbainNote() {
    const note = readInput("#arbainNoteInput", "#hadithNote");
    if (!note) return;

    const notes = getArray("arbainNotes");

    notes.push({
      id: uid(),
      hadith: arbainIndex + 1,
      note,
      date: todayKey()
    });

    save("arbainNotes", notes);

    const input = firstExisting(["#arbainNoteInput", "#hadithNote"]);
    if (input) input.value = "";

    renderArbainNotes();
    notify("Hadith note saved.");
  }

  function renderHadithNotes() {
    const container = firstExisting([
      "#hadithNotesList",
      "#savedHadithNotes"
    ]);

    if (!container) return;

    container.innerHTML = getArray("arbainNotes").map(note => `
      <div class="hadith-note">
        <strong>Hadith ${escapeHTML(note.hadith)}</strong>
        <p>${escapeHTML(note.note)}</p>
        <small>${escapeHTML(note.date)}</small>
        <button onclick="deleteHadithNote('${escapeHTML(note.id)}')">Delete</button>
      </div>
    `).join("") || "<p>No notes saved yet.</p>";
  }

  function deleteHadithNote(id) {
    save("arbainNotes",
      getArray("arbainNotes").filter(note => String(note.id) !== String(id))
    );
    renderHadithNotes();
  }

  window.renderArbain = renderArbain;
  window.nextHadith = nextHadith;
  window.prevHadith = prevHadith;
  window.nextArbainHadith = nextHadith;
  window.prevArbainHadith = prevHadith;
  window.toggleArbainBookmark = toggleArbainBookmark;
  window.renderArbainNotes = renderArbainNotes;
  window.saveArbainNote = saveArbainNote;
  window.deleteArbainNote = deleteArbainNote;
  window.goToHadith = goToHadith;
  window.renderHadithNotes = renderHadithNotes;
  window.deleteHadithNote = deleteHadithNote;

  /* =========================================================
     13. SADAQAH AND DEEN GOALS
     ========================================================= */

  function getSadaqah() {
    return getArray("sadaqah");
  }

  function addSadaqah() {
    const description = readInput("#sadaqahDescription", "#charityDescription");
    const amount = Number(getValue("#sadaqahAmount", "#charityAmount")) || 0;

    if (!description && !amount) {
      notify("Add a charity entry first.");
      return;
    }

    const items = getSadaqah();
    items.push({
      id: uid(),
      description,
      amount,
      date: todayKey()
    });

    save("sadaqah", items);
    renderSadaqah();
  }

  function deleteSadaqah(id) {
    save("sadaqah",
      getSadaqah().filter(item => String(item.id) !== String(id))
    );
    renderSadaqah();
  }

  function renderSadaqah() {
    const container = firstExisting(["#sadaqahList", "#charityList"]);
    if (!container) return;

    container.innerHTML = getSadaqah().map(item => `
      <div class="sadaqah-item">
        <span>${escapeHTML(item.description)}</span>
        <span>${escapeHTML(item.amount)}</span>
        <small>${escapeHTML(item.date)}</small>
        <button onclick="deleteSadaqah('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No charity entries yet.</p>";
  }

  function getDeenGoals() {
    return getArray("deenGoals");
  }

  function addDeenGoal() {
    const title = readInput("#deenGoalInput", "#newDeenGoal");
    if (!title) return;

    const goals = getDeenGoals();
    goals.push({ id: uid(), title, completed: false });
    save("deenGoals", goals);
    renderDeenGoals();
  }

  function toggleDeenGoal(id) {
    const goals = getDeenGoals();
    const goal = goals.find(item => String(item.id) === String(id));
    if (!goal) return;

    goal.completed = !goal.completed;
    save("deenGoals", goals);
    renderDeenGoals();
  }

  function deleteDeenGoal(id) {
    save("deenGoals",
      getDeenGoals().filter(item => String(item.id) !== String(id))
    );
    renderDeenGoals();
  }

  function renderDeenGoals() {
    const container = firstExisting(["#deenGoalsList", "#deenGoalList"]);
    if (!container) return;

    container.innerHTML = getDeenGoals().map(goal => `
      <div class="deen-goal ${goal.completed ? "completed" : ""}">
        <label>
          <input type="checkbox"
            ${goal.completed ? "checked" : ""}
            onchange="toggleDeenGoal('${escapeHTML(goal.id)}')">
          ${escapeHTML(goal.title)}
        </label>
        <button onclick="deleteDeenGoal('${escapeHTML(goal.id)}')">×</button>
      </div>
    `).join("") || "<p>No Deen goals added.</p>";
  }

  function renderTahajjud() {
    const data = getObject("tahajjud");
    const checkbox = firstExisting(["#tahajjudCheck", "#tahajjudDone"]);

    if (checkbox) {
      checkbox.checked = Boolean(data[todayKey()]);
    }
  }

  function saveTahajjud(value) {
    const data = getObject("tahajjud");
    data[todayKey()] = Boolean(value);
    save("tahajjud", data);
    renderTahajjud();
  }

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

    loadArbainHadith();
  }

  window.renderSalah = renderSalah;
  window.saveSalah = saveSalah;
  window.setDhikrPhrase = setDhikrPhrase;
  window.setDhikrTarget = setDhikrTarget;
  window.incrementDhikr = incrementDhikr;
  window.addDhikr = incrementDhikr;
  window.resetDhikr = resetDhikr;
  window.renderDhikr = renderDhikr;
  window.saveQuranProgress = saveQuranProgress;
  window.renderQuranProgress = renderQuranProgress;
  window.addFastingDay = addFastingDay;
  window.deleteFastingDay = deleteFastingDay;
  window.renderFasting = renderFasting;
  window.addDua = addDua;
  window.deleteDua = deleteDua;
  window.renderDuas = renderDuas;
  window.addSadaqah = addSadaqah;
  window.deleteSadaqah = deleteSadaqah;
  window.renderSadaqah = renderSadaqah;
  window.addDeenGoal = addDeenGoal;
  window.toggleDeenGoal = toggleDeenGoal;
  window.deleteDeenGoal = deleteDeenGoal;
  window.renderDeenGoals = renderDeenGoals;
  window.saveTahajjud = saveTahajjud;
  window.renderTahajjud = renderTahajjud;
  window.renderDeen = renderDeen;

  /* =========================================================
     14. QIBLA AND PRAYER TIMES
     ========================================================= */

  const KAABA_LAT = 21.4225;
  const KAABA_LON = 39.8262;

  function calculateQibla(latitude, longitude) {
    const toRadians = value => value * Math.PI / 180;
    const toDegrees = value => value * 180 / Math.PI;

    const lat1 = toRadians(latitude);
    const lat2 = toRadians(KAABA_LAT);
    const deltaLon = toRadians(KAABA_LON - longitude);

    const y = Math.sin(deltaLon);
    const x = Math.cos(lat1) * Math.tan(lat2) -
      Math.sin(lat1) * Math.cos(deltaLon);

    return (toDegrees(Math.atan2(y, x)) + 360) % 360;
  }

  function findQibla() {
    if (!navigator.geolocation) {
      notify("Location is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(position => {
      const { latitude, longitude } = position.coords;
      const direction = calculateQibla(latitude, longitude);

      setText("#qiblaDirection", `${Math.round(direction)}°`);

      const compass = firstExisting(["#qiblaCompass", "#compassNeedle"]);
      if (compass) {
        compass.style.transform = `rotate(${direction}deg)`;
      }

      save("qiblaDirection", direction);
      notify("Qibla direction calculated.");
    }, () => {
      notify("Please allow location access to find Qibla.");
    });
  }

  function startQiblaCompass() {
    if (typeof DeviceOrientationEvent === "undefined") {
      findQibla();
      return;
    }

    const start = () => {
      window.addEventListener("deviceorientation", event => {
        const heading = event.webkitCompassHeading ??
          (event.alpha == null ? null : 360 - event.alpha);

        if (heading == null) return;

        const direction = Number(load("qiblaDirection", 0));
        const rotation = direction - heading;

        const compass = firstExisting(["#qiblaCompass", "#compassNeedle"]);
        if (compass) {
          compass.style.transform = `rotate(${rotation}deg)`;
        }
      });
    };

    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      DeviceOrientationEvent.requestPermission()
        .then(permission => {
          if (permission === "granted") start();
        })
        .catch(() => findQibla());
    } else {
      start();
    }
  }

  async function detectSalahAndQibla() {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(async position => {
      const { latitude, longitude } = position.coords;
      const direction = calculateQibla(latitude, longitude);

      save("qiblaDirection", direction);
      setText("#qiblaDirection", `${Math.round(direction)}°`);

      const compass = firstExisting(["#qiblaCompass", "#compassNeedle"]);
      if (compass) {
        compass.style.transform = `rotate(${direction}deg)`;
      }

      try {
        const url = `https://api.aladhan.com/v1/timings/${Math.floor(Date.now() / 1000)}?latitude=${latitude}&longitude=${longitude}&method=3`;
        const response = await fetch(url);
        const result = await response.json();

        if (result.code !== 200) return;

        const timings = result.data.timings;

        Object.entries(timings).forEach(([name, time]) => {
          const element = $(`[data-prayer-time="${name}"]`) ||
            $(`#${name.toLowerCase()}Time`);

          if (element) element.textContent = time;
        });

        save("prayerTimings", timings);
      } catch (error) {
        console.warn("Prayer timings unavailable:", error);
      }
    }, () => {
      console.warn("Location permission was not granted.");
    });
  }

  window.findQibla = findQibla;
  window.startQiblaCompass = startQiblaCompass;
  window.detectSalahAndQibla = detectSalahAndQibla;

  /* =========================================================
     15. WELLNESS — MOOD, HABITS, WORKOUTS
     ========================================================= */

  function saveMood(mood) {
    const value = mood || readInput("#moodInput", "#moodSelect");

    if (!value) {
      notify("Choose a mood first.");
      return;
    }

    const history = getArray("moodHistory");

    history.push({
      id: uid(),
      mood: value,
      date: todayKey(),
      createdAt: new Date().toISOString()
    });

    save("moodHistory", history);
    renderMood();
    notify("Mood saved.");
  }

  function renderMood() {
    const history = getArray("moodHistory");
    const today = history.filter(item => item.date === todayKey());
    const latest = today[today.length - 1];

    setText("#currentMood", latest?.mood || "Not recorded");

    const container = firstExisting(["#moodHistory", "#moodList"]);
    if (!container) return;

    container.innerHTML = history.slice(-14).reverse().map(item => `
      <div class="mood-item">
        <span>${escapeHTML(item.mood)}</span>
        <small>${escapeHTML(item.date)}</small>
      </div>
    `).join("") || "<p>No mood entries yet.</p>";
  }

  function getHabits() {
    return getArray("habits");
  }

  function addHabit() {
    const title = readInput("#habitInput", "#newHabit", "#habitName");
    if (!title) return;

    const habits = getHabits();
    habits.push({
      id: uid(),
      title,
      completedDates: []
    });

    save("habits", habits);
    renderHabits();
  }

  function toggleHabit(id) {
    const habits = getHabits();
    const habit = habits.find(item => String(item.id) === String(id));
    if (!habit) return;

    if (!Array.isArray(habit.completedDates)) {
      habit.completedDates = [];
    }

    const index = habit.completedDates.indexOf(todayKey());

    if (index >= 0) {
      habit.completedDates.splice(index, 1);
    } else {
      habit.completedDates.push(todayKey());
    }

    save("habits", habits);
    renderHabits();
  }

  function deleteHabit(id) {
    save("habits",
      getHabits().filter(item => String(item.id) !== String(id))
    );
    renderHabits();
  }

  function renderHabits() {
    const container = firstExisting(["#habitsList", "#habitList"]);
    if (!container) return;

    container.innerHTML = getHabits().map(habit => {
      const done = (habit.completedDates || []).includes(todayKey());

      return `
        <div class="habit-item ${done ? "completed" : ""}">
          <label>
            <input type="checkbox"
              ${done ? "checked" : ""}
              onchange="toggleHabit('${escapeHTML(habit.id)}')">
            ${escapeHTML(habit.title)}
          </label>
          <button onclick="deleteHabit('${escapeHTML(habit.id)}')">×</button>
        </div>
      `;
    }).join("") || "<p>No habits added yet.</p>";
  }

  function getWorkouts() {
    return getArray("workouts");
  }

  function addWorkout() {
    const name = readInput("#workoutName", "#workoutInput");
    const duration = Number(getValue("#workoutDuration")) || 0;
    const type = readInput("#workoutType");

    if (!name) {
      notify("Enter a workout.");
      return;
    }

    const workouts = getWorkouts();
    workouts.push({ id: uid(), name, duration, type, date: todayKey() });
    save("workouts", workouts);
    renderWorkouts();
  }

  function deleteWorkout(id) {
    save("workouts",
      getWorkouts().filter(item => String(item.id) !== String(id))
    );
    renderWorkouts();
  }

  function renderWorkouts() {
    const container = firstExisting(["#workoutsList", "#workoutList"]);
    if (!container) return;

    container.innerHTML = getWorkouts().slice().reverse().map(workout => `
      <div class="workout-item">
        <strong>${escapeHTML(workout.name)}</strong>
        <span>${escapeHTML(workout.duration)} min</span>
        <small>${escapeHTML(workout.type || "")} · ${escapeHTML(workout.date)}</small>
        <button onclick="deleteWorkout('${escapeHTML(workout.id)}')">×</button>
      </div>
    `).join("") || "<p>No workouts recorded.</p>";
  }

  window.saveMood = saveMood;
  window.renderMood = renderMood;
  window.addHabit = addHabit;
  window.toggleHabit = toggleHabit;
  window.deleteHabit = deleteHabit;
  window.renderHabits = renderHabits;
  window.addWorkout = addWorkout;
  window.deleteWorkout = deleteWorkout;
  window.renderWorkouts = renderWorkouts;

  /* =========================================================
     16. WELLNESS CHECK-INS
     ========================================================= */

  function getCheckins() {
    return getArray("wellnessCheckins");
  }

  function saveCheckin() {
    const sleep = readInput("#sleepHours", "#sleepInput");
    const energy = readInput("#energyLevel", "#energyInput");
    const notes = readInput("#wellnessNotes", "#checkinNotes");

    const checkins = getCheckins();

    checkins.push({
      id: uid(),
      date: todayKey(),
      sleep,
      energy,
      notes
    });

    save("wellnessCheckins", checkins);
    renderCheckins();
    notify("Check-in saved.");
  }

  function renderCheckins() {
    const container = firstExisting(["#checkinsList", "#wellnessHistory"]);
    if (!container) return;

    container.innerHTML = getCheckins().slice().reverse().map(item => `
      <div class="checkin-item">
        <strong>${escapeHTML(item.date)}</strong>
        <p>Sleep: ${escapeHTML(item.sleep || "—")}</p>
        <p>Energy: ${escapeHTML(item.energy || "—")}</p>
        <p>${escapeHTML(item.notes || "")}</p>
      </div>
    `).join("") || "<p>No check-ins yet.</p>";
  }

  window.saveCheckin = saveCheckin;
  window.renderCheckins = renderCheckins;

  /* =========================================================
     17. SKINCARE
     ========================================================= */

  function getSkincare() {
    return getArray("skincare");
  }

  function addSkincare() {
    const name = readInput("#skincareInput", "#skincareName");
    const routine = readInput("#skincareRoutine") || "Daily";

    if (!name) return;

    const items = getSkincare();
    items.push({
      id: uid(),
      name,
      routine,
      completed: false
    });

    save("skincare", items);
    renderSkincare();
  }

  function toggleSkincare(id) {
    const items = getSkincare();
    const item = items.find(entry => String(entry.id) === String(id));
    if (!item) return;

    item.completed = !item.completed;
    save("skincare", items);
    renderSkincare();
  }

  function deleteSkincare(id) {
    save("skincare",
      getSkincare().filter(item => String(item.id) !== String(id))
    );
    renderSkincare();
  }

  function renderSkincare() {
    const container = firstExisting(["#skincareList", "#skinCareList"]);
    if (!container) return;

    container.innerHTML = getSkincare().map(item => `
      <div class="skincare-item">
        <label>
          <input type="checkbox"
            ${item.completed ? "checked" : ""}
            onchange="toggleSkincare('${escapeHTML(item.id)}')">
          ${escapeHTML(item.name)}
        </label>
        <small>${escapeHTML(item.routine)}</small>
        <button onclick="deleteSkincare('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No skincare routine added.</p>";
  }

  window.addSkincare = addSkincare;
  window.toggleSkincare = toggleSkincare;
  window.deleteSkincare = deleteSkincare;
  window.renderSkincare = renderSkincare;

  /* =========================================================
     18. HEALTH NOTES AND PERIOD TRACKER
     ========================================================= */

  function getHealthNotes() {
    return getArray("healthNotes");
  }

  function addHealthNote() {
    const note = readInput("#healthNoteInput", "#healthNote");
    if (!note) return;

    const notes = getHealthNotes();
    notes.push({ id: uid(), note, date: todayKey() });
    save("healthNotes", notes);

    const input = firstExisting(["#healthNoteInput", "#healthNote"]);
    if (input) input.value = "";

    renderHealthNotes();
  }

  function deleteHealthNote(id) {
    save("healthNotes",
      getHealthNotes().filter(item => String(item.id) !== String(id))
    );
    renderHealthNotes();
  }

  function renderHealthNotes() {
    const container = firstExisting(["#healthNotesList", "#healthNoteList"]);
    if (!container) return;

    container.innerHTML = getHealthNotes().slice().reverse().map(item => `
      <div class="health-note">
        <p>${escapeHTML(item.note)}</p>
        <small>${escapeHTML(item.date)}</small>
        <button onclick="deleteHealthNote('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No health notes saved.</p>";
  }

  function getPeriodData() {
    return getArray("periodDates");
  }

  function addPeriodDate() {
    const date = readInput("#periodDate", "#periodStartDate") || todayKey();
    const dates = getPeriodData();

    if (!dates.includes(date)) {
      dates.push(date);
      dates.sort();
      save("periodDates", dates);
    }

    renderPeriod();
  }

  function deletePeriodDate(date) {
    save("periodDates",
      getPeriodData().filter(item => item !== date)
    );
    renderPeriod();
  }

  function renderPeriod() {
    const container = firstExisting(["#periodHistory", "#periodList"]);
    if (!container) return;

    const dates = getPeriodData();

    container.innerHTML = dates.map(date => `
      <div class="period-item">
        <span>${escapeHTML(date)}</span>
        <button onclick="deletePeriodDate('${escapeHTML(date)}')">×</button>
      </div>
    `).join("") || "<p>No dates recorded.</p>";

    if (dates.length >= 2) {
      const previous = new Date(dates[dates.length - 2] + "T00:00:00");
      const latest = new Date(dates[dates.length - 1] + "T00:00:00");
      const days = Math.round((latest - previous) / 86400000);
      setText("#cycleLength", `${days} days`);
    }
  }

  window.addHealthNote = addHealthNote;
  window.deleteHealthNote = deleteHealthNote;
  window.renderHealthNotes = renderHealthNotes;
  window.addPeriodDate = addPeriodDate;
  window.deletePeriodDate = deletePeriodDate;
  window.renderPeriod = renderPeriod;

  /* =========================================================
     19. WEEKLY PLANNER
     ========================================================= */

  function getWeeklyPlan() {
    return getObject("weeklyPlan");
  }

  function saveWeeklyPlan() {
    const fields = $$("[data-weekday], .week-input");
    const plan = getWeeklyPlan();

    fields.forEach(field => {
      const key = field.dataset.weekday ||
        field.id ||
        field.name;

      if (key) plan[key] = field.value;
    });

    save("weeklyPlan", plan);
    notify("Weekly plan saved.");
    renderWeek();
  }

  function renderWeek() {
    const plan = getWeeklyPlan();

    $$("[data-weekday], .week-input").forEach(field => {
      const key = field.dataset.weekday ||
        field.id ||
        field.name;

      if (key && plan[key] !== undefined &&
          document.activeElement !== field) {
        field.value = plan[key];
      }
    });

    const container = firstExisting(["#weeklyOverview", "#weekOverview"]);
    if (container) {
      const days = [
        "Monday", "Tuesday", "Wednesday", "Thursday",
        "Friday", "Saturday", "Sunday"
      ];

      container.innerHTML = days.map(day => `
        <div class="week-overview-item">
          <strong>${day}</strong>
          <p>${escapeHTML(plan[day] || plan[day.toLowerCase()] || "No plan yet")}</p>
        </div>
      `).join("");
    }
  }

  window.saveWeeklyPlan = saveWeeklyPlan;
  window.renderWeek = renderWeek;

  /* =========================================================
     20. BUDGET
     ========================================================= */

  function getBudgetEntries() {
    return getArray("budgetEntries");
  }

  function addBudgetEntry() {
    const title = readInput("#budgetTitle", "#budgetDescription", "#expenseName");
    const amount = Number(getValue("#budgetAmount", "#expenseAmount")) || 0;
    const type = readInput("#budgetType", "#expenseType") || "expense";
    const category = readInput("#budgetCategory", "#expenseCategory");
    const date = readInput("#budgetDate") || todayKey();

    if (!title || amount <= 0) {
      notify("Enter a description and a valid amount.");
      return;
    }

    const entries = getBudgetEntries();

    entries.push({
      id: uid(),
      title,
      amount,
      type: type.toLowerCase(),
      category,
      date
    });

    save("budgetEntries", entries);
    renderBudget();
    notify("Budget entry saved.");
  }

  function deleteBudgetEntry(id) {
    save("budgetEntries",
      getBudgetEntries().filter(item => String(item.id) !== String(id))
    );
    renderBudget();
  }

  function renderBudget() {
    const entries = getBudgetEntries();

    const income = entries
      .filter(item => item.type === "income")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const expenses = entries
      .filter(item => item.type !== "income")
      .reduce((sum, item) => sum + Number(item.amount), 0);

    const currency = load("currency", "£");

    setText("#totalIncome", `${currency}${income.toFixed(2)}`);
    setText("#totalExpenses", `${currency}${expenses.toFixed(2)}`);
    setText("#budgetBalance", `${currency}${(income - expenses).toFixed(2)}`);

    const container = firstExisting([
      "#budgetList",
      "#budgetEntries",
      "#expensesList"
    ]);

    if (!container) return;

    container.innerHTML = entries.slice().reverse().map(item => `
      <div class="budget-item">
        <div>
          <strong>${escapeHTML(item.title)}</strong>
          <small>${escapeHTML(item.category || "")} · ${escapeHTML(item.date)}</small>
        </div>
        <span>${item.type === "income" ? "+" : "-"}${currency}${Number(item.amount).toFixed(2)}</span>
        <button onclick="deleteBudgetEntry('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No budget entries yet.</p>";
  }

  window.addBudgetEntry = addBudgetEntry;
  window.deleteBudgetEntry = deleteBudgetEntry;
  window.renderBudget = renderBudget;

  /* =========================================================
     21. JOURNAL
     ========================================================= */

  function getJournalEntries() {
    return getArray("journalEntries");
  }

  function saveJournalEntry() {
    const title = readInput("#journalTitle", "#entryTitle");
    const content = readInput("#journalContent", "#journalText", "#entryContent");

    if (!content) {
      notify("Write something before saving.");
      return;
    }

    const entries = getJournalEntries();

    entries.push({
      id: uid(),
      title: title || "My Journal",
      content,
      date: todayKey(),
      createdAt: new Date().toISOString()
    });

    save("journalEntries", entries);

    ["#journalTitle", "#entryTitle", "#journalContent",
      "#journalText", "#entryContent"
    ].forEach(selector => {
      const element = $(selector);
      if (element) element.value = "";
    });

    renderJournal();
    notify("Journal entry saved.");
  }

  function deleteJournalEntry(id) {
    save("journalEntries",
      getJournalEntries().filter(item => String(item.id) !== String(id))
    );
    renderJournal();
  }

  function renderJournal() {
    const container = firstExisting([
      "#journalEntries",
      "#journalList",
      "#entriesList"
    ]);

    if (!container) return;

    container.innerHTML = getJournalEntries().slice().reverse().map(entry => `
      <article class="journal-entry">
        <h3>${escapeHTML(entry.title)}</h3>
        <small>${escapeHTML(entry.date)}</small>
        <p>${escapeHTML(entry.content)}</p>
        <button onclick="deleteJournalEntry('${escapeHTML(entry.id)}')">Delete</button>
      </article>
    `).join("") || "<p>Your journal entries will appear here.</p>";
  }

  window.saveJournalEntry = saveJournalEntry;
  window.addJournalEntry = saveJournalEntry;
  window.deleteJournalEntry = deleteJournalEntry;
  window.renderJournal = renderJournal;

  /* =========================================================
     22. LIFESTYLE
     ========================================================= */

  function getLifestyleItems() {
    return getArray("lifestyleItems");
  }

  function addLifestyleItem() {
    const title = readInput("#lifestyleInput", "#lifestyleTitle", "#newLifestyle");
    const category = readInput("#lifestyleCategory");

    if (!title) return;

    const items = getLifestyleItems();
    items.push({
      id: uid(),
      title,
      category,
      completed: false
    });

    save("lifestyleItems", items);
    renderLifestyle();
  }

  function toggleLifestyleItem(id) {
    const items = getLifestyleItems();
    const item = items.find(entry => String(entry.id) === String(id));

    if (!item) return;

    item.completed = !item.completed;
    save("lifestyleItems", items);
    renderLifestyle();
  }

  function deleteLifestyleItem(id) {
    save("lifestyleItems",
      getLifestyleItems().filter(item => String(item.id) !== String(id))
    );
    renderLifestyle();
  }

  function renderLifestyle() {
    const container = firstExisting([
      "#lifestyleList",
      "#lifestyleItems"
    ]);

    if (!container) return;

    container.innerHTML = getLifestyleItems().map(item => `
      <div class="lifestyle-item ${item.completed ? "completed" : ""}">
        <label>
          <input type="checkbox"
            ${item.completed ? "checked" : ""}
            onchange="toggleLifestyleItem('${escapeHTML(item.id)}')">
          ${escapeHTML(item.title)}
        </label>
        <small>${escapeHTML(item.category || "")}</small>
        <button onclick="deleteLifestyleItem('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No lifestyle items added.</p>";
  }

  window.addLifestyleItem = addLifestyleItem;
  window.toggleLifestyleItem = toggleLifestyleItem;
  window.deleteLifestyleItem = deleteLifestyleItem;
  window.renderLifestyle = renderLifestyle;

  /* =========================================================
     23. REMINDERS
     ========================================================= */

  function getReminders() {
    return getArray("reminders");
  }

  function addReminder() {
    const title = readInput("#reminderInput", "#reminderTitle");
    const date = readInput("#reminderDate") || todayKey();
    const time = readInput("#reminderTime");

    if (!title) return;

    const reminders = getReminders();
    reminders.push({ id: uid(), title, date, time, completed: false });
    save("reminders", reminders);
    renderReminders();
  }

  function toggleReminder(id) {
    const reminders = getReminders();
    const reminder = reminders.find(item => String(item.id) === String(id));

    if (!reminder) return;

    reminder.completed = !reminder.completed;
    save("reminders", reminders);
    renderReminders();
  }

  function deleteReminder(id) {
    save("reminders",
      getReminders().filter(item => String(item.id) !== String(id))
    );
    renderReminders();
  }

  function renderReminders() {
    const container = firstExisting(["#remindersList", "#reminderList"]);
    if (!container) return;

    container.innerHTML = getReminders().map(item => `
      <div class="reminder-item ${item.completed ? "completed" : ""}">
        <label>
          <input type="checkbox"
            ${item.completed ? "checked" : ""}
            onchange="toggleReminder('${escapeHTML(item.id)}')">
          ${escapeHTML(item.title)}
        </label>
        <small>${escapeHTML(item.date)} ${escapeHTML(item.time || "")}</small>
        <button onclick="deleteReminder('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>No reminders yet.</p>";
  }

  window.addReminder = addReminder;
  window.toggleReminder = toggleReminder;
  window.deleteReminder = deleteReminder;
  window.renderReminders = renderReminders;

  /* =========================================================
     24. GRATITUDE AND MINDSET
     ========================================================= */

  function getGratitude() {
    return getArray("gratitude");
  }

  function saveGratitude() {
    const text = readInput("#gratitudeInput", "#gratitudeText");
    if (!text) return;

    const entries = getGratitude();
    entries.push({ id: uid(), text, date: todayKey() });
    save("gratitude", entries);

    const input = firstExisting(["#gratitudeInput", "#gratitudeText"]);
    if (input) input.value = "";

    renderGratitude();
  }

  function deleteGratitude(id) {
    save("gratitude",
      getGratitude().filter(item => String(item.id) !== String(id))
    );
    renderGratitude();
  }

  function renderGratitude() {
    const container = firstExisting(["#gratitudeList", "#gratitudeEntries"]);
    if (!container) return;

    container.innerHTML = getGratitude().slice().reverse().map(item => `
      <div class="gratitude-item">
        <p>${escapeHTML(item.text)}</p>
        <small>${escapeHTML(item.date)}</small>
        <button onclick="deleteGratitude('${escapeHTML(item.id)}')">×</button>
      </div>
    `).join("") || "<p>What are you grateful for today?</p>";
  }

  function saveMindset() {
    const text = readInput("#mindsetInput", "#mindsetText");
    if (!text) return;

    const entries = getArray("mindsetEntries");
    entries.push({ id: uid(), text, date: todayKey() });
    save("mindsetEntries", entries);

    renderMindset();
  }

  function renderMindset() {
    const container = firstExisting(["#mindsetList", "#mindsetEntries"]);
    if (!container) return;

    container.innerHTML = getArray("mindsetEntries")
      .slice().reverse().map(item => `
        <div class="mindset-item">
          <p>${escapeHTML(item.text)}</p>
          <small>${escapeHTML(item.date)}</small>
        </div>
      `).join("") || "<p>Your mindset notes will appear here.</p>";
  }

  window.saveGratitude = saveGratitude;
  window.deleteGratitude = deleteGratitude;
  window.renderGratitude = renderGratitude;
  window.saveMindset = saveMindset;
  window.renderMindset = renderMindset;

  /* =========================================================
     25. CUSTOM LINKS AND SECTIONS
     ========================================================= */

  function getCustomLinks() {
    return getArray("customLinks");
  }

  function addCustomLink() {
    const title = readInput("#customLinkTitle", "#linkTitle", "#customAppName");
    const url = readInput("#customLinkUrl", "#linkUrl", "#customAppUrl");

    if (!title || !url) {
      notify("Enter a link title and URL.");
      return;
    }

    let safeURL;

    try {
      safeURL = new URL(url);
    } catch {
      notify("Please enter a valid URL.");
      return;
    }

    if (!["http:", "https:"].includes(safeURL.protocol)) {
      notify("Only web links are allowed.");
      return;
    }

    const links = getCustomLinks();
    links.push({ id: uid(), title, url: safeURL.href });
    save("customLinks", links);
    renderCustomLinks();
  }

  function deleteCustomLink(id) {
    save("customLinks",
      getCustomLinks().filter(item => String(item.id) !== String(id))
    );
    renderCustomLinks();
  }

  function renderCustomLinks() {
    const container = firstExisting(["#customLinksList", "#customLinks"]);
    if (!container) return;

    container.innerHTML = getCustomLinks().map(link => `
      <div class="custom-link">
        <a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">
          ${escapeHTML(link.title)}
        </a>
        <button onclick="deleteCustomLink('${escapeHTML(link.id)}')">×</button>
      </div>
    `).join("") || "<p>No custom links yet.</p>";
  }

  function getCustomSections() {
    return getArray("customSections");
  }

  function addCustomSection() {
    const title = readInput("#customSectionTitle", "#sectionTitle", "#customSectionName");
    const content = readInput("#customSectionContent", "#sectionContent");

    if (!title) return;

    const sections = getCustomSections();
    sections.push({ id: uid(), title, content });
    save("customSections", sections);
    renderCustomSections();
  }

  function deleteCustomSection(id) {
    save("customSections",
      getCustomSections().filter(item => String(item.id) !== String(id))
    );
    renderCustomSections();
  }

  function renderCustomSections() {
    const container = firstExisting([
      "#customSectionsList",
      "#customSections"
    ]);

    if (!container) return;

    container.innerHTML = getCustomSections().map(section => `
      <div class="custom-section">
        <h3>${escapeHTML(section.title)}</h3>
        <p>${escapeHTML(section.content || "")}</p>
        <button onclick="deleteCustomSection('${escapeHTML(section.id)}')">Delete</button>
      </div>
    `).join("") || "";
  }

  window.addCustomLink = addCustomLink;
  window.deleteCustomLink = deleteCustomLink;
  window.renderCustomLinks = renderCustomLinks;
  window.addCustomSection = addCustomSection;
  window.deleteCustomSection = deleteCustomSection;
  window.renderCustomSections = renderCustomSections;

  /* =========================================================
     26. SETTINGS, NAME, THEMES AND WALLPAPER
     ========================================================= */

  function loadPlannerName() {
    const name = load("plannerName", "");
    const input = firstExisting(["#plannerName", "#nameInput"]);
    if (input && document.activeElement !== input) input.value = name;

    setText("#displayPlannerName", name || "My Planner");
  }

  function savePlannerName(value) {
    const name = value || readInput("#plannerName", "#nameInput", "#bannerNameInput");
    save("plannerName", name);
    loadPlannerName();
    notify("Name saved.");
  }

  function applySavedTheme() {
    const theme = load("theme", "default");

    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
    document.body.classList.remove(
      "theme-default",
      "theme-pink",
      "theme-dark",
      "theme-lavender",
      "theme-blue",
      "theme-green"
    );

    document.body.classList.add(`theme-${theme}`);

    $$("[data-theme-choice]").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.themeChoice === theme
      );
    });
  }

  function setTheme(theme) {
    if (!theme) return;

    save("theme", theme);
    applySavedTheme();
  }

  // Expose the theme setter for the existing inline Settings controls.
  // The controls also receive delegated listeners during app startup.
  window.setTheme = setTheme;


  function applyWallpaper() {
    const wallpaper = load("wallpaper", "");

    if (wallpaper) {
      document.body.style.backgroundImage = `url("${wallpaper}")`;
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundAttachment = "fixed";
    }
  }

  function saveWallpaper(url) {
    if (!url) return;

    save("wallpaper", url);
    applyWallpaper();
  }

  function uploadGalleryBackdrop(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      notify("Please choose an image file.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = reader.result;

      try {
        localStorage.setItem(PREFIX + "wallpaperImage", image);
        document.body.style.backgroundImage = `url("${image}")`;
        document.body.style.backgroundSize = "cover";
        document.body.style.backgroundAttachment = "fixed";
        notify("Wallpaper updated.");
      } catch {
        notify("This image is too large to save. Try a smaller image.");
      }
    };

    reader.readAsDataURL(file);
  }

  function removeWallpaper() {
    remove("wallpaper");
    remove("wallpaperImage");
    document.body.style.backgroundImage = "";
    notify("Wallpaper removed.");
  }

  function renderSettings() {
    loadPlannerName();
    applySavedTheme();
    applyWallpaper();
  }

  window.loadPlannerName = loadPlannerName;
  window.savePlannerName = savePlannerName;
  window.applySavedTheme = applySavedTheme;
  window.setTheme = setTheme;
  window.applyWallpaper = applyWallpaper;
  window.saveWallpaper = saveWallpaper;
  window.uploadGalleryBackdrop = uploadGalleryBackdrop;
  window.removeWallpaper = removeWallpaper;
  window.renderSettings = renderSettings;

  /* =========================================================
     27. BACKUP AND RESTORE
     ========================================================= */

  function exportBackup() {
    const data = {};

    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);

      if (key && key.startsWith(PREFIX)) {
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
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `productive-backup-${todayKey()}.json`;

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    URL.revokeObjectURL(url);

    notify("Backup downloaded.");
  }

  function importBackup(eventOrFile) {
    const file = eventOrFile?.target?.files?.[0] ||
      (eventOrFile instanceof File ? eventOrFile : null);

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const backup = JSON.parse(reader.result);
        const data = backup.data || backup;

        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Invalid backup file.");
        }

        const keys = Object.keys(data).filter(key =>
          key.startsWith(PREFIX)
        );

        if (!keys.length) {
          throw new Error("No Productive planner data found.");
        }

        const confirmed = window.confirm(
          "Restore this backup? Existing planner data with matching keys will be replaced."
        );

        if (!confirmed) return;

        keys.forEach(key => {
          const value = data[key];

          if (typeof value === "string") {
            localStorage.setItem(key, value);
          } else {
            localStorage.setItem(key, JSON.stringify(value));
          }
        });

        notify("Backup restored. Reloading planner…");

        setTimeout(() => location.reload(), 700);
      } catch (error) {
        console.error(error);
        notify("Could not restore this backup file.");
      }
    };

    reader.onerror = () => notify("Could not read the backup file.");
    reader.readAsText(file);
  }

  function restoreFile(event) {
    importBackup(event);
  }

  window.exportBackup = exportBackup;
  window.importBackup = importBackup;
  window.restoreFile = restoreFile;

  /* =========================================================
     28. DAILY AND GENERAL RENDER HELPERS
     ========================================================= */

  function renderBigGoals() {
    renderGoals();
  }

  function renderYearlyGoals() {
    const goals = getArray("yearlyGoals");
    const container = firstExisting(["#yearlyGoalsList", "#yearlyGoals"]);

    if (!container) return;

    container.innerHTML = goals.map(goal => `
      <div class="yearly-goal">
        <span>${escapeHTML(goal.title || goal.text || "")}</span>
      </div>
    `).join("") || "<p>No yearly goals yet.</p>";
  }

  function renderMeals() {
    const meals = getArray("meals");
    const container = firstExisting(["#mealsList", "#mealList"]);

    if (!container) return;

    container.innerHTML = meals.map(meal => `
      <div class="meal-item">
        <strong>${escapeHTML(meal.title || meal.name || "")}</strong>
        <span>${escapeHTML(meal.date || "")}</span>
      </div>
    `).join("") || "<p>No meals planned.</p>";
  }

  /* =========================================================
     29. COMPLETE RENDER
     ========================================================= */

  function renderEverything() {
    renderHome();
    renderDaily();
    renderWater();
    renderCalendar();
    renderCalendarEvents();
    renderGoals();
    renderBigGoals();
    renderYearlyGoals();
    renderStudy();
    renderFlashcards();
    renderExams();
    renderDeen();
    renderMood();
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
    renderReminders();
    renderGratitude();
    renderMindset();
    renderMeals();
    renderRepairedFeatures();
    renderCustomLinks();
    renderCustomSections();
    renderSettings();
  }

  window.renderEverything = renderEverything;


  /* =========================================================
     28A. REPAIRED DASHBOARD ACTIONS
     ========================================================= */

  function addTimetable() {
    const title = readInput("#ttTask");
    if (!title) return notify("Enter an activity first.");
    const items = getArray("timetable");
    items.push({ id: uid(), title, start: readInput("#ttStart"), end: readInput("#ttEnd"), date: todayKey() });
    save("timetable", items);
    ["#ttTask", "#ttStart", "#ttEnd"].forEach(sel => { const el = $(sel); if (el) el.value = ""; });
    renderTimetable();
    notify("Timetable item added.");
  }

  function renderTimetable() {
    const el = $("#timetableList");
    if (!el) return;
    el.innerHTML = getArray("timetable").slice().reverse().map(item => `
      <div class="timetable-item"><strong>${escapeHTML(item.title)}</strong>
      <span>${escapeHTML(item.start || "")}${item.end ? " – " + escapeHTML(item.end) : ""}</span>
      <small>${escapeHTML(item.date || "")}</small>
      <button type="button" onclick="deleteTimetable('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>No timetable activities yet.</p>";
  }

  function deleteTimetable(id) {
    save("timetable", getArray("timetable").filter(item => String(item.id) !== String(id)));
    renderTimetable();
  }

  function addMeal() {
    const title = readInput("#mealInput");
    if (!title) return notify("Enter a meal first.");
    const items = getArray("meals");
    items.push({ id: uid(), title, type: readInput("#mealType") || "Meal", date: todayKey() });
    save("meals", items);
    $("#mealInput").value = "";
    renderMeals();
  }

  function setWaterGoal() {
    const goal = Number(getValue("#waterGoalInput"));
    if (!Number.isFinite(goal) || goal < 1 || goal > 30) return notify("Choose a water goal between 1 and 30.");
    save("waterTarget", goal);
    renderWater();
    notify("Water goal saved.");
  }

  function addGratitude() { saveGratitude(); }
  function shareWin() {
    const text = readInput("#winInput");
    if (!text) return notify("Write your little win first.");
    const items = getArray("dailyWins");
    items.push({ id: uid(), text, date: todayKey() });
    save("dailyWins", items);
    $("#winInput").value = "";
    renderWins();
    notify("Your win has been saved.");
  }

  function renderWins() {
    const card = $("#winInput")?.closest(".sheet-card");
    if (!card) return;
    let list = card.querySelector("#dailyWinsList");
    if (!list) { list = document.createElement("div"); list.id = "dailyWinsList"; card.appendChild(list); }
    list.innerHTML = getArray("dailyWins").slice().reverse().map(item => `
      <div class="win-item"><p>${escapeHTML(item.text)}</p><small>${escapeHTML(item.date)}</small>
      <button type="button" onclick="deleteWin('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>Your saved wins will appear here.</p>";
  }
  function deleteWin(id) {
    save("dailyWins", getArray("dailyWins").filter(item => String(item.id) !== String(id)));
    renderWins();
  }

  function addBigGoal() {
    const title = readInput("#bigGoalInput");
    if (!title) return notify("Enter a goal first.");
    const goals = getArray("goals");
    goals.push({ id: uid(), title, category: "Big goal", completed: false, createdAt: todayKey() });
    save("goals", goals);
    $("#bigGoalInput").value = "";
    renderGoals();
    notify("Big goal added.");
  }

  function addYearlyGoal() {
    const title = readInput("#yearlyGoalInput");
    if (!title) return notify("Enter a yearly goal first.");
    const goals = getArray("yearlyGoals");
    goals.push({ id: uid(), title, createdAt: todayKey() });
    save("yearlyGoals", goals);
    $("#yearlyGoalInput").value = "";
    renderYearlyGoals();
  }

  function addTahajjud() {
    const checked = Boolean($("#tahajjudCheck")?.checked);
    const data = getObject("tahajjud");
    data[todayKey()] = checked;
    save("tahajjud", data);
    const times = getObject("tahajjudTimes");
    times[todayKey()] = readInput("#tahajjudTime");
    save("tahajjudTimes", times);
    renderTahajjud();
    notify(checked ? "Tahajjud entry saved." : "Tahajjud marked as not completed.");
  }

  function addFast() {
    const note = readInput("#fastNote");
    if (!note) return notify("Add a fasting note or occasion.");
    const entries = getArray("fastingNotes");
    entries.push({ id: uid(), note, date: todayKey() });
    save("fastingNotes", entries);
    $("#fastNote").value = "";
    renderFastingNotes();
  }
  function renderFastingNotes() {
    const el = $("#fastingList");
    if (!el) return;
    const entries = getArray("fastingNotes");
    const existing = getFasting().map(item => `<div class="fasting-item"><span>${escapeHTML(item.date)}</span><span>${escapeHTML(item.type)}</span><button type="button" onclick="deleteFastingDay('${escapeHTML(item.id)}')">Delete</button></div>`).join("");
    el.innerHTML = existing + entries.slice().reverse().map(item => `
      <div class="fasting-item"><span>${escapeHTML(item.note)}</span><small>${escapeHTML(item.date)}</small>
      <button type="button" onclick="deleteFastNote('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>No fasting entries yet.</p>";
  }
  function deleteFastNote(id) {
    save("fastingNotes", getArray("fastingNotes").filter(item => String(item.id) !== String(id)));
    renderFastingNotes();
  }

  function addHadith() {
    const text = readInput("#hadithInput");
    if (!text) return notify("Write a Hadith or reflection first.");
    const entries = getArray("personalHadith");
    entries.push({ id: uid(), text, source: readInput("#hadithSource"), date: todayKey() });
    save("personalHadith", entries);
    $("#hadithInput").value = "";
    $("#hadithSource").value = "";
    renderPersonalHadith();
  }
  function renderPersonalHadith() {
    const el = $("#hadithList");
    if (!el) return;
    el.innerHTML = getArray("personalHadith").slice().reverse().map(item => `
      <div class="hadith-note"><p>${escapeHTML(item.text)}</p><small>${escapeHTML(item.source || "Personal reflection")} · ${escapeHTML(item.date)}</small>
      <button type="button" onclick="deleteHadith('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>Your saved Hadith and reflections will appear here.</p>";
  }
  function deleteHadith(id) {
    save("personalHadith", getArray("personalHadith").filter(item => String(item.id) !== String(id)));
    renderPersonalHadith();
  }

  function countDhikr() { incrementDhikr(); }
  function undoDhikr() {
    const data = getDhikr();
    if (data.date !== todayKey()) { data.count = 0; data.date = todayKey(); }
    data.count = Math.max(0, (Number(data.count) || 0) - 1);
    save("dhikr", data);
    renderDhikr();
  }

  function addCheckin() {
    const entries = getArray("wellnessCheckins");
    entries.push({ id: uid(), date: todayKey(), mood: readInput("#checkinMood"), notes: readInput("#checkinNote") });
    save("wellnessCheckins", entries);
    $("#checkinNote").value = "";
    renderCheckinHistory();
    notify("Wellness check-in saved.");
  }
  function renderCheckinHistory() {
    const el = $("#checkinHistory");
    if (!el) return;
    el.innerHTML = getArray("wellnessCheckins").slice().reverse().map(item => `
      <div class="checkin-item"><strong>${escapeHTML(item.date)} · ${escapeHTML(item.mood || "")}</strong>
      <p>${escapeHTML(item.notes || "")}</p></div>`
    ).join("") || "<p>Your check-ins will appear here.</p>";
  }

  function savePeriod() { addPeriodDate(); notify("Period start date saved."); }
  function saveWeeklyReflection() {
    const text = readInput("#weeklyReflection");
    if (!text) return notify("Write a reflection first.");
    const entries = getArray("weeklyReflections");
    entries.push({ id: uid(), text, date: todayKey() });
    save("weeklyReflections", entries);
    $("#weeklyReflection").value = "";
    renderWeeklyReflections();
    notify("Weekly reflection saved.");
  }
  function renderWeeklyReflections() {
    const input = $("#weeklyReflection");
    const card = input?.closest(".sheet-card");
    if (!card) return;
    let list = card.querySelector("#weeklyReflectionList");
    if (!list) { list = document.createElement("div"); list.id = "weeklyReflectionList"; card.appendChild(list); }
    list.innerHTML = getArray("weeklyReflections").slice().reverse().map(item => `
      <div class="reflection-item"><p>${escapeHTML(item.text)}</p><small>${escapeHTML(item.date)}</small></div>`
    ).join("") || "";
  }

  function saveBudget() {
    const amount = Number(getValue("#monthlyBudgetInput"));
    if (!Number.isFinite(amount) || amount < 0) return notify("Enter a valid monthly budget.");
    save("monthlyBudget", amount);
    setText("#monthlyBudgetDisplay", `Monthly budget: £${amount.toFixed(2)}`);
    notify("Monthly budget saved.");
  }
  function addTransaction() {
    const title = readInput("#txLabel");
    const amount = Number(getValue("#txAmount"));
    if (!title || !Number.isFinite(amount) || amount <= 0) return notify("Enter a description and an amount greater than zero.");
    const entries = getBudgetEntries();
    entries.push({ id: uid(), title, amount, type: readInput("#txType") || "expense", date: readInput("#txDate") || todayKey() });
    save("budgetEntries", entries);
    ["#txLabel", "#txAmount", "#txDate"].forEach(sel => { const el = $(sel); if (el) el.value = ""; });
    renderBudget();
    renderTransactions();
  }
  function renderTransactions() {
    const el = $("#transactionList");
    if (!el) return;
    const currency = load("currency", "£");
    el.innerHTML = getBudgetEntries().slice().reverse().map(item => `
      <div class="budget-item"><strong>${escapeHTML(item.title)}</strong>
      <span>${item.type === "income" ? "+" : "−"}${currency}${Number(item.amount).toFixed(2)}</span>
      <small>${escapeHTML(item.date)}</small>
      <button type="button" onclick="deleteTransaction('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>No transactions yet.</p>";
  }
  function deleteTransaction(id) {
    save("budgetEntries", getBudgetEntries().filter(item => String(item.id) !== String(id)));
    renderBudget(); renderTransactions();
  }

  function addSavingsGoal() {
    const title = readInput("#savingsName"), target = Number(getValue("#savingsAmount"));
    if (!title || !Number.isFinite(target) || target <= 0) return notify("Enter a savings goal and a target amount.");
    const items = getArray("savingsGoals");
    items.push({ id: uid(), title, target, saved: 0, date: todayKey() });
    save("savingsGoals", items);
    $("#savingsName").value = ""; $("#savingsAmount").value = "";
    renderSavingsGoals();
  }
  function renderSavingsGoals() {
    const el = $("#savingsGoals"); if (!el) return;
    el.innerHTML = getArray("savingsGoals").map(item => `
      <div class="savings-goal"><strong>${escapeHTML(item.title)}</strong><p>Target: £${Number(item.target).toFixed(2)}</p></div>`
    ).join("") || "<p>No savings goals yet.</p>";
  }

  function addBill() {
    const title = readInput("#billName"), amount = Number(getValue("#billAmount")), date = readInput("#billDate");
    if (!title || !Number.isFinite(amount) || amount < 0) return notify("Enter a bill name and valid amount.");
    const items = getArray("financeBills");
    items.push({ id: uid(), title, amount, date });
    save("financeBills", items);
    ["#billName", "#billAmount", "#billDate"].forEach(sel => { const el = $(sel); if (el) el.value = ""; });
    renderBills();
  }
  function renderBills() {
    const el = $("#financeBills"); if (!el) return;
    el.innerHTML = getArray("financeBills").map(item => `
      <div class="bill-item"><strong>${escapeHTML(item.title)}</strong><span>£${Number(item.amount).toFixed(2)}</span><small>${escapeHTML(item.date || "")}</small>
      <button type="button" onclick="deleteBill('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>No bills added yet.</p>";
  }
  function deleteBill(id) {
    save("financeBills", getArray("financeBills").filter(item => String(item.id) !== String(id)));
    renderBills();
  }

  function addJournalGratitude() {
    const text = readInput("#journalGratitude");
    if (!text) return notify("Write a gratitude memory first.");
    const entries = getArray("journalGratitude");
    entries.push({ id: uid(), text, date: todayKey() });
    save("journalGratitude", entries);
    $("#journalGratitude").value = "";
    renderJournalGratitude();
  }
  function renderJournalGratitude() {
    const el = $("#gratitudeMemories"); if (!el) return;
    el.innerHTML = getArray("journalGratitude").slice().reverse().map(item => `
      <div class="gratitude-item"><p>${escapeHTML(item.text)}</p><small>${escapeHTML(item.date)}</small>
      <button type="button" onclick="deleteJournalGratitude('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>Your gratitude memories will appear here.</p>";
  }
  function deleteJournalGratitude(id) {
    save("journalGratitude", getArray("journalGratitude").filter(item => String(item.id) !== String(id)));
    renderJournalGratitude();
  }
  function saveMonthlyReflection() {
    const text = readInput("#reflectionInput");
    if (!text) return notify("Write a monthly reflection first.");
    const entries = getArray("monthlyReflections");
    entries.push({ id: uid(), text, date: todayKey() });
    save("monthlyReflections", entries);
    $("#reflectionInput").value = "";
    renderMonthlyReflections();
  }
  function renderMonthlyReflections() {
    const el = $("#monthlyReflections"); if (!el) return;
    el.innerHTML = getArray("monthlyReflections").slice().reverse().map(item => `
      <div class="reflection-item"><p>${escapeHTML(item.text)}</p><small>${escapeHTML(item.date)}</small></div>`
    ).join("") || "<p>Your monthly reflections will appear here.</p>";
  }

  function addRoutine() { addNamedLifestyleItem("#routineInput", "homeRoutines", "Home routine"); }
  function addShoppingItem() { addNamedLifestyleItem("#shoppingInput", "shoppingItems", "Shopping item"); }
  function addBucketItem() { addNamedLifestyleItem("#bucketInput", "bucketItems", "Bucket list item"); }
  function addVisionItem() {
    const text = readInput("#visionInput");
    if (!text) return notify("Add something to your vision board first.");
    const items = getArray("visionItems");
    items.push({ id: uid(), text, date: todayKey() });
    save("visionItems", items); $("#visionInput").value = ""; renderVisionItems();
  }
  function addNamedLifestyleItem(selector, key, label) {
    const title = readInput(selector);
    if (!title) return notify("Enter " + label.toLowerCase() + " first.");
    const items = getArray(key);
    items.push({ id: uid(), title, completed: false, date: todayKey() });
    save(key, items);
    $(selector).value = "";
    renderNamedLifestyleLists();
  }
  function renderNamedLifestyleLists() {
    const configs = [
      ["homeRoutines", "homeRoutines", "routine"],
      ["shoppingList", "shoppingItems", "shopping"],
      ["bucketList", "bucketItems", "bucket"]
    ];
    configs.forEach(([selector, key, kind]) => {
      const el = $("#" + selector); if (!el) return;
      el.innerHTML = getArray(key).map(item => `
        <div class="lifestyle-item"><label><input type="checkbox" ${item.completed ? "checked" : ""} onchange="toggleNamedItem('${kind}','${escapeHTML(item.id)}')">${escapeHTML(item.title)}</label>
        <button type="button" onclick="deleteNamedItem('${kind}','${escapeHTML(item.id)}')">Delete</button></div>`
      ).join("") || "<p>Nothing added yet.</p>";
    });
  }
  function toggleNamedItem(kind, id) {
    const key = ({ routine: "homeRoutines", shopping: "shoppingItems", bucket: "bucketItems" })[kind];
    if (!key) return;
    const items = getArray(key), item = items.find(x => String(x.id) === String(id));
    if (!item) return; item.completed = !item.completed; save(key, items); renderNamedLifestyleLists();
  }
  function deleteNamedItem(kind, id) {
    const key = ({ routine: "homeRoutines", shopping: "shoppingItems", bucket: "bucketItems" })[kind];
    if (!key) return;
    save(key, getArray(key).filter(x => String(x.id) !== String(id))); renderNamedLifestyleLists();
  }
  function renderVisionItems() {
    const el = $("#visionBoard"); if (!el) return;
    el.innerHTML = getArray("visionItems").slice().reverse().map(item => `
      <div class="vision-item"><p>${escapeHTML(item.text)}</p><small>${escapeHTML(item.date)}</small>
      <button type="button" onclick="deleteVisionItem('${escapeHTML(item.id)}')">Delete</button></div>`
    ).join("") || "<p>Your vision notes will appear here.</p>";
  }
  function deleteVisionItem(id) {
    save("visionItems", getArray("visionItems").filter(item => String(item.id) !== String(id))); renderVisionItems();
  }

  function updatePlannerName() { savePlannerName(readInput("#bannerNameInput")); }
  function setWallpaper(color) {
    if (!/^#[0-9a-f]{6}$/i.test(String(color || ""))) return notify("Choose a valid colour.");
    save("wallpaperColor", color);
    document.body.style.backgroundImage = "none";
    document.body.style.backgroundColor = color;
    notify("Wallpaper colour applied.");
  }
  function resetBackdrop() {
    remove("wallpaper"); remove("wallpaperImage"); remove("wallpaperColor");
    document.body.style.backgroundImage = ""; document.body.style.backgroundColor = "";
    applySavedTheme(); notify("Wallpaper reset.");
  }

  function renderRepairedFeatures() {
    renderTimetable(); renderWins(); renderFastingNotes(); renderPersonalHadith();
    renderCheckinHistory(); renderWeeklyReflections(); renderTransactions();
    renderSavingsGoals(); renderBills(); renderJournalGratitude(); renderMonthlyReflections();
    renderNamedLifestyleLists(); renderVisionItems();
    setText("#monthlyBudgetDisplay", load("monthlyBudget", null) === null ? "" : `Monthly budget: £${Number(load("monthlyBudget", 0)).toFixed(2)}`);
  }

  const repairedHandlers = {
    addTimetable, deleteTimetable, addMeal, setWaterGoal, addGratitude, shareWin, deleteWin,
    addBigGoal, addYearlyGoal, addTahajjud, addFast, deleteFastNote, addHadith, deleteHadith,
    countDhikr, undoDhikr, addCheckin, savePeriod, saveWeeklyReflection, saveBudget,
    addTransaction, deleteTransaction, addSavingsGoal, addBill, deleteBill, addJournalGratitude,
    deleteJournalGratitude, saveMonthlyReflection, addRoutine, addShoppingItem, addBucketItem,
    addVisionItem, deleteVisionItem, toggleNamedItem, deleteNamedItem, updatePlannerName,
    setWallpaper, resetBackdrop
  };
  Object.entries(repairedHandlers).forEach(([name, fn]) => { window[name] = fn; });

  /* =========================================================
     30. GLOBAL COMPATIBILITY
     ========================================================= */

  window.load = load;
  window.save = save;
  window.removeStoredValue = remove;
  window.todayKey = todayKey;
  window.notify = notify;

  window.renderHome = renderHome;
  window.renderDaily = renderDaily;
  window.renderGoals = renderGoals;
  window.renderStudy = renderStudy;
  window.renderWellness = function () {
    renderMood();
    renderWorkouts();
    renderCheckins();
    renderHabits();
    renderSkincare();
    renderHealthNotes();
    renderPeriod();
  };

  window.renderWeek = renderWeek;
  window.renderBudget = renderBudget;
  window.renderJournal = renderJournal;
  window.renderLifestyle = renderLifestyle;

  /* =========================================================
     31. AUTOMATIC EVENT BINDINGS
     ========================================================= */

  function bindIfPresent(selector, eventName, callback) {
    const element = $(selector);
    if (!element || element.dataset.productiveBound === "true") return;

    element.addEventListener(eventName, callback);
    element.dataset.productiveBound = "true";
  }

  function bindEvents() {
    $$("[data-tab]").forEach(button => {
      if (button.dataset.productiveBound === "true") return;

      button.addEventListener("click", event => {
        event.preventDefault();
        switchTab(button.dataset.tab, button);
      });

      button.dataset.productiveBound = "true";
    });

    bindIfPresent("#backupFile", "change", importBackup);
    bindIfPresent("#restoreFile", "change", importBackup);
    bindIfPresent("#wallpaperUpload", "change", uploadGalleryBackdrop);

    bindIfPresent("#plannerName", "change", event => {
      savePlannerName(event.target.value);
    });

    bindIfPresent("#customDhikr", "keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        setDhikrPhrase(event.target.value);
      }
    });

    bindIfPresent("#dhikrPhrase", "keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        setDhikrPhrase(event.target.value);
      }
    });

    bindIfPresent("#dhikrTarget", "change", event => {
      setDhikrTarget(event.target.value);
    });

    bindIfPresent("#waterTarget", "change", event => {
      window.setWaterTarget(event.target.value);
    });

    bindIfPresent("#taskInput", "keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        addTask();
      }
    });

    bindIfPresent("#newTask", "keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        addTask();
      }
    });

    bindIfPresent("#goalInput", "keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        addGoal();
      }
    });

    bindIfPresent("#habitInput", "keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        addHabit();
      }
    });
  }


  // Add-on entries that users can create inside each dashboard section.
  function initialiseCustomSectionSlots() {
    $(".tab-content .sheet-card").forEach((card, index) => {
      if (card.querySelector(".custom-slots")) return;
      const tab = card.closest(".tab-content");
      const title = card.querySelector(".sheet-title h2")?.textContent.trim() || "Section";
      const key = (tab?.id || "app") + ":" + index + ":" + title.toLowerCase();
      const wrap = document.createElement("section");
      wrap.className = "custom-slots";
      const heading = document.createElement("h3");
      heading.textContent = "Extra slots";
      const list = document.createElement("div");
      list.className = "custom-slot-list";
      const controls = document.createElement("div");
      controls.className = "custom-slot-controls";
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = "Add an extra item or note…";
      input.setAttribute("aria-label", "Extra item for " + title);
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "+ Add slot";
      const render = () => {
        list.replaceChildren();
        const all = getObject("customSectionSlots");
        (Array.isArray(all[key]) ? all[key] : []).forEach(item => {
          const row = document.createElement("div");
          row.className = "custom-slot-item";
          const value = document.createElement("span");
          value.textContent = item.text;
          const remove = document.createElement("button");
          remove.type = "button";
          remove.className = "custom-slot-delete";
          remove.textContent = "Remove";
          remove.addEventListener("click", () => {
            const current = getObject("customSectionSlots");
            current[key] = (current[key] || []).filter(x => x.id !== item.id);
            save("customSectionSlots", current);
            render();
          });
          row.append(value, remove);
          list.appendChild(row);
        });
        if (!list.children.length) {
          const empty = document.createElement("p");
          empty.className = "custom-slot-empty";
          empty.textContent = "No extra items yet.";
          list.appendChild(empty);
        }
      };
      const add = () => {
        const value = input.value.trim();
        if (!value) return;
        const all = getObject("customSectionSlots");
        const entries = Array.isArray(all[key]) ? all[key] : [];
        entries.push({ id: String(Date.now()) + "-" + Math.random().toString(36).slice(2), text: value });
        all[key] = entries;
        save("customSectionSlots", all);
        input.value = "";
        render();
      };
      button.addEventListener("click", add);
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") { event.preventDefault(); add(); }
      });
      controls.append(input, button);
      wrap.append(heading, list, controls);
      card.appendChild(wrap);
      render();
    });
  }

  /* =========================================================
     32. STARTUP
     ========================================================= */

  function bindAppearanceControls() {
    document.querySelectorAll("[data-theme-choice]").forEach(button => {
      button.addEventListener("click", event => {
        event.preventDefault();
        const theme = button.dataset.themeChoice;
        if (!theme) return;
        setTheme(theme);
      });
    });
  }

  function initialiseProductive() {
    bindEvents();
    bindAppearanceControls();

    renderEverything();
    initialiseCustomSectionSlots();

    const savedTab = load("lastTab", "home");
    const initialTab = normaliseTab(savedTab);

    if (!switchTab(initialTab)) {
      switchTab("home");
    }

    updatePomodoroDisplay();

    const wallpaperImage = load("wallpaperImage", "");

    if (wallpaperImage) {
      document.body.style.backgroundImage = `url("${wallpaperImage}")`;
      document.body.style.backgroundSize = "cover";
      document.body.style.backgroundAttachment = "fixed";
    }

    const dateElement = $("#todayDate");

    if (dateElement) {
      dateElement.textContent = new Date().toLocaleDateString(undefined, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    }

    loadArbainHadith();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiseProductive);
  } else {
    initialiseProductive();
  }

})();
