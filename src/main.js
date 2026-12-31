
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

// =====================================
// STUDYMATE - GUEST MODE
// اطلاعات مهمان فقط در حافظه موقت مرورگر
// =====================================

let isGuestMode = false;

const guestData = {
    plans: {},
    settings: {
        maxSession: 60,
        breakTime: 15,
        longBreakAfter: 3,
        longBreak: 30
    },
    tasks: [],
    messages: [],
    nextTaskId: 1
};

async function guestApiRequest(url, method = "GET", body = null) {
    const requestUrl = new URL(url, window.location.origin);
    const path = requestUrl.pathname;
    const params = requestUrl.searchParams;

    // برنامه‌های مطالعه
    if (path === "/api/plans/range" && method === "GET") {
        const start = params.get("start");
        const end = params.get("end");

        const plans = Object.entries(guestData.plans)
            .filter(([date]) => date >= start && date <= end)
            .map(([date, schedule]) => ({ date, schedule }));

        return { plans };
    }

    if (path.startsWith("/api/plans/")) {
        const date = path.split("/").pop();

        if (method === "GET") {
            return {
                schedule: guestData.plans[date] || []
            };
        }

        if (method === "PUT") {
            guestData.plans[date] = Array.isArray(body?.schedule)
                ? body.schedule
                : [];

            return { message: "برنامه به‌صورت موقت ثبت شد." };
        }
    }

    // تنظیمات
    if (path === "/api/settings") {
        if (method === "GET") {
            return { settings: { ...guestData.settings } };
        }

        if (method === "PUT") {
            guestData.settings = {
                ...guestData.settings,
                ...(body?.settings || {})
            };

            return { message: "تنظیمات به‌صورت موقت اعمال شدند." };
        }
    }

    // فهرست وظایف
    if (path === "/api/tasks" && method === "GET") {
        return { tasks: [...guestData.tasks] };
    }

    if (path === "/api/tasks" && method === "POST") {
        const task = {
            id: guestData.nextTaskId++,
            ...body,
            completed: false
        };

        guestData.tasks.push(task);
        return { task };
    }

    const taskMatch = path.match(/^\/api\/tasks\/(\d+)(?:\/complete)?$/);

    if (taskMatch) {
        const id = Number(taskMatch[1]);
        const taskIndex = guestData.tasks.findIndex(task => task.id === id);

        if (method === "DELETE") {
            guestData.tasks = guestData.tasks.filter(task => task.id !== id);
            return { message: "کار حذف شد." };
        }

        if (taskIndex !== -1 && method === "PUT") {
            guestData.tasks[taskIndex] = {
                ...guestData.tasks[taskIndex],
                ...body,
                id
            };

            return { message: "کار ویرایش شد." };
        }

        if (
            taskIndex !== -1 &&
            method === "PATCH" &&
            path.endsWith("/complete")
        ) {
            guestData.tasks[taskIndex].completed = Boolean(body?.completed);
            return { message: "وضعیت کار تغییر کرد." };
        }
    }

    // گفت‌وگو با مشاور
    if (path === "/api/chat" && method === "GET") {
        return { messages: [...guestData.messages] };
    }

    if (path === "/api/chat" && method === "POST") {
        guestData.messages.push({
            ...body,
            created_at: new Date().toISOString()
        });

        return { message: "پیام به‌صورت موقت ثبت شد." };
    }

    // رتبه‌بندی برای مهمان نمایش داده نمی‌شود
    if (path === "/api/leaderboard" && method === "GET") {
        return { users: [] };
    }

    throw new Error("این درخواست در حالت مهمان پشتیبانی نمی‌شود.");
}


async function getCsrfToken() {
    const response = await fetch("/api/csrf", {
        credentials: "same-origin"
    });

    if (!response.ok) {
        throw new Error("خطا در دریافت توکن امنیتی");
    }

    const data = await response.json();
    return data.csrfToken;
}

async function apiRequest(url, method = "GET", body = null) {
    if (isGuestMode) {
    return guestApiRequest(url, method.toUpperCase(), body);
}
    const normalizedMethod = method.toUpperCase();

    const options = {
        method: normalizedMethod,
        credentials: "same-origin",
        headers: {}
    };

    // برای درخواست‌های تغییردهنده، توکن CSRF ارسال شود
    if (!["GET", "HEAD", "OPTIONS"].includes(normalizedMethod)) {
        options.headers["X-CSRF-Token"] = await getCsrfToken();
    }

    if (body !== null) {
        options.headers["Content-Type"] = "application/json";
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    const contentType = response.headers.get("content-type") || "";
    let data = {};

    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        const responseText = await response.text();
        data = { message: responseText };
    }

    if (!response.ok) {
        throw new Error(
            data.message || "خطا در ارتباط با سرور"
        );
    }

    return data;
}
   
let schedule = [];
let selectedScheduleDate = "";
let selectedSession = null;
let timerInterval = null;
let remainingSeconds = 0;
let timerRunning = false;

const colors = [
    "#713B4B",
    "#A65F70",
    "#DDAEAD"
];

// Navigation
function showPage(pageName) {
    $$(".page").forEach(page => page.classList.remove("active"));
    $$(".nav-btn").forEach(btn => btn.classList.remove("active"));

    $("#" + pageName).classList.add("active");

    const nav = $(`.nav-btn[data-page="${pageName}"]`);
    if (nav) nav.classList.add("active");

    if (pageName === "dashboard") renderDashboard();
    if (pageName === "schedule") renderSchedule();
    if (pageName === "tasks") renderTasks();
    if (pageName === "calendar") renderStudyCalendar();
}

$$(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => showPage(btn.dataset.page));
});
// =====================================
// STUDYMATE - SECURE CLICK HANDLERS
// =====================================

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;

    switch (action) {
        case "show-planner":
            showPage("planner");
            break;

        case "show-schedule":
            showPage("schedule");
            break;

        case "remove-row":
            removeRow(button);
            break;

        case "add-slot":
            addSlot();
            break;

        case "add-subject":
            addSubject();
            break;

        case "generate-plan":
            generatePlan();
            break;

        case "start-timer":
            startTimer();
            break;

        case "pause-timer":
            pauseTimer();
            break;

        case "reset-timer":
            resetTimer();
            break;

        case "skip-session":
            skipSession();
            break;

        case "calendar-prev":
            moveStudyCalendar(-1);
            break;

        case "calendar-next":
            moveStudyCalendar(1);
            break;

        case "calendar-today":
            goToStudyCalendarToday();
            break;

        case "calendar-view":
            changeStudyCalendarView(button.dataset.view);
            break;
        case "open-calendar-session":
            openCalendarSession(
                button.dataset.date,
                Number(button.dataset.index)
            );
            break;

        case "select-session":
            selectSession(Number(button.dataset.index));
            break;

        case "remove-schedule-session":
            removeScheduleSession(Number(button.dataset.index));
            break;

        case "toggle-task-completed":
            toggleTaskCompleted(
                Number(button.dataset.taskId),
                button.dataset.completed === "true"
            );
            break;

        case "edit-task":
            editTask(Number(button.dataset.taskId));
            break;

        case "delete-task":
            deleteTask(Number(button.dataset.taskId));
            break;
        case "quick-message":
            quickMessage(button.dataset.message);
            break;
    }
});
// Add time slots
function addSlot() {
    const row = document.createElement("div");
    row.className = "slot-row";

    row.innerHTML = `
        <div class="field">
            <label>از ساعت</label>
            <input type="time" class="slot-start" value="8:00">
        </div>
        <div class="field">
            <label>تا ساعت</label>
            <input type="time" class="slot-end" value="12:00">
        </div>
        <button type="button" class="remove-btn" data-action="remove-row">×</button>
    `;

    $("#freeSlots").appendChild(row);
}
const addSlotBtn = $("#addSlotBtn");

if (addSlotBtn) {
    addSlotBtn.addEventListener("click", addSlot);
}
function removeRow(button) {
    const row = button.closest(".slot-row, .subject-row");

    if (!row) return;

    const container = row.parentElement;

    const rows = container.querySelectorAll(
        ".slot-row, .subject-row"
    );

    if (rows.length <= 1) {
        alert("حداقل یک مورد باید باقی بماند.");
        return;
    }

    row.remove();
}
// Add subjects
function addSubject() {
    const row = document.createElement("div");
    row.className = "subject-row";

    row.innerHTML = `
        <input class="subject-name" placeholder="نام درس">
        <input class="subject-duration" type="number" min="1" value="60">
        <select class="subject-priority">
            <option value="3">زیاد</option>
            <option value="2" selected>متوسط</option>
            <option value="1">کم</option>
        </select>
        <button type="button" class="remove-btn" data-action="remove-row">×</button>
    `;

    $("#subjects").appendChild(row);
}


// Time utilities
function timeToMinutes(time) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
}

function minutesToTime(minutes) {
    const hours = Math.floor(minutes / 60) % 24;
    const mins = minutes % 60;

    return String(hours).padStart(2, "0") + ":" +
           String(mins).padStart(2, "0");
}

function formatMinutes(minutes) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    if (hours && mins) return `${hours} ساعت و ${mins} دقیقه`;
    if (hours) return `${hours} ساعت`;
    return `${mins} دقیقه`;
}

document.querySelectorAll('input[type="time"]').forEach(input => {
    input.addEventListener('click', function () {
        if (this.showPicker) {
            this.showPicker();
        }
    });
});
document.addEventListener('touchend', function(e) {
    const input = e.target.closest('.subject-duration');

    if (input) {
        input.focus();
    }
});
// Generate study plan
async function generatePlan() {
    const message = $("#plannerMessage");

    message.textContent = "";
    message.style.color = "var(--red)";

    const slots = $$(".slot-row").map(row => ({
        start: row.querySelector(".slot-start").value,
        end: row.querySelector(".slot-end").value
    }));

    if (!slots.length || slots.some(s => !s.start || !s.end)) {
        message.textContent = "لطفاً تمام بازه‌های زمانی را تکمیل کن.";
        return;
    }

    const parsedSlots = slots.map(s => ({
        start: timeToMinutes(s.start),
        end: timeToMinutes(s.end)
    }));

    if (parsedSlots.some(s => s.end <= s.start)) {
        message.textContent = "ساعت پایان باید بعد از ساعت شروع باشد.";
        return;
    }

    parsedSlots.sort((a, b) => a.start - b.start);

    for (let i = 1; i < parsedSlots.length; i++) {
        if (parsedSlots[i].start < parsedSlots[i - 1].end) {
            message.textContent = "بازه‌های زمانی نباید تداخل داشته باشند.";
            return;
        }
    }

    const subjects = $$(".subject-row").map((row, index) => ({
        name: row.querySelector(".subject-name").value.trim(),
        duration: Number(row.querySelector(".subject-duration").value),
        priority: Number(row.querySelector(".subject-priority").value),
        color: colors[index % colors.length]
    }));

    if (!subjects.length || subjects.some(s =>
        !s.name || !Number.isFinite(s.duration) || s.duration <= 0
    )) {
        message.textContent = "اطلاعات درس‌ها را بررسی کن.";
        return;
    }

    const maxSession = Number($("#maxSession").value);
    const breakTime = Number($("#breakTime").value);
    const longBreakAfter = Number($("#longBreakAfter").value);
    const longBreak = Number($("#longBreak").value);

    if (
    !Number.isInteger(maxSession) || maxSession < 15 || maxSession > 240 ||
    !Number.isInteger(breakTime) || breakTime < 5 || breakTime > 120 ||
    !Number.isInteger(longBreakAfter) || longBreakAfter < 1 || longBreakAfter > 20 ||
    !Number.isInteger(longBreak) || longBreak < 5 || longBreak > 120
) {
    message.textContent = "تنظیمات زمان معتبر نیستند.";
    return;
}
    subjects.sort((a, b) => b.priority - a.priority);

    const tasks = subjects.map(s => ({ ...s }));
    const newSchedule = [];

    let studySessions = 0;

    function addBreak(start, duration, name) {
        if (duration <= 0) return;

        newSchedule.push({
            type: "break",
            name,
            start,
            end: start + duration,
            duration,
            completed: false
        });
    }

    parsedSlots.forEach(slot => {
        let current = slot.start;
        let sessionsInSlot = 0;

        while (current < slot.end) {
            const task = tasks.find(t => t.duration > 0);
            if (!task) break;

            const available = slot.end - current;

            let duration = Math.min(
                maxSession,
                task.duration,
                available
            );

            if (duration <= 0) break;

            let breakDuration = 0;
            let breakName = "استراحت کوتاه";

            if (studySessions > 0 && breakTime > 0) {
                if (
                    longBreakAfter > 0 &&
                    sessionsInSlot > 0 &&
                    sessionsInSlot % longBreakAfter === 0 &&
                    longBreak > 0
                ) {
                    breakDuration = longBreak;
                    breakName = "استراحت طولانی";
                } else {
                    breakDuration = breakTime;
                }
            }

            if (breakDuration > 0 && available < duration + breakDuration) {
                duration = available - breakDuration;
            }

            if (duration <= 0) break;

            if (breakDuration > 0) {
                addBreak(current, breakDuration, breakName);
                current += breakDuration;
            }

            newSchedule.push({
                type: "study",
                name: task.name,
                start: current,
                end: current + duration,
                duration,
                color: task.color,
                completed: false
            });

            task.duration -= duration;
            current += duration;

            studySessions++;
            sessionsInSlot++;
        }
    });

    if (!newSchedule.some(s => s.type === "study")) {
        message.textContent = "زمان کافی برای مطالعه وجود ندارد.";
        return;
    }
schedule = newSchedule;

selectedScheduleDate = $("#studyDate").value;
$("#scheduleDate").value = selectedScheduleDate;

selectedSession = null;
remainingSeconds = 0;

    clearInterval(timerInterval);
    timerRunning = false;

    saveSchedule()
    .then(() => {
        renderSchedule();
        renderDashboard();
        updateTimerDisplay();
    })
    .catch(error => {
        console.error(error);
        alert("ذخیره برنامه ناموفق بود.");
    });
    const remaining = tasks.reduce(
        (sum, task) => sum + task.duration, 0
    );

    message.style.color = "var(--green)";

    message.textContent = remaining > 0
        ? `برنامه ساخته شد؛ ${formatMinutes(remaining)} از مطالعه باقی مانده و در ساعات آزاد جا نشده است.`
        : "برنامه مطالعاتی با موفقیت ساخته شد! 🎉";

    showPage("schedule");
}

async function saveSchedule() {

    const date = selectedScheduleDate;

    if (!date) {
        throw new Error("تاریخ برنامه مشخص نشده است.");
    }

    await apiRequest(`/api/plans/${date}`, "PUT", {
        schedule
    });
    // به‌روزرسانی نشانگر تقویم‌های باز
document.querySelectorAll(".custom-calendar").forEach(calendar => {
    const inputId = calendar.dataset.calendar;
    const state = calendarStates[inputId];

    if (
        state &&
        state.month.getFullYear() === Number(date.slice(0, 4)) &&
        state.month.getMonth() === Number(date.slice(5, 7)) - 1
    ) {
        const popup = calendar.querySelector(".calendar-popup");

        if (popup.classList.contains("active")) {
            const nextButton = calendar.querySelector(
                `[data-calendar-next="${inputId}"]`
            );

            nextButton.click();
            calendar.querySelector(
                `[data-calendar-prev="${inputId}"]`
            ).click();
        }
    }
});
}


// Load schedule for selected date

async function loadSchedule(date = selectedScheduleDate) {

    if (!date) {
        date = $("#scheduleDate").value || $("#studyDate").value;
    }

    // ذخیره برنامه قبلی، قبل از تغییر تاریخ
    if (selectedScheduleDate && timerRunning) {

        clearInterval(timerInterval);
        timerRunning = false;

        await saveSchedule();
    }

    // انتخاب تاریخ جدید
    selectedScheduleDate = date;

    const data = await apiRequest(`/api/plans/${date}`);

    schedule = data.schedule || [];

    selectedSession = null;
    remainingSeconds = 0;
    timerRunning = false;

    clearInterval(timerInterval);

    renderSchedule();
    renderDashboard();
    updateTimerDisplay();
}
// =====================================
// STUDYMATE - STUDY CALENDAR
// =====================================

let studyCalendarMode = "month";
let studyCalendarDate = new Date();
let studyCalendarPlans = [];

function getCalendarDateRange() {

    const date = new Date(studyCalendarDate);
    let start;
    let end;

    if (studyCalendarMode === "month") {

        start = new Date(
            date.getFullYear(),
            date.getMonth(),
            1
        );

        const firstDay = start.getDay();
        const offset = (firstDay + 6) % 7;

        start.setDate(start.getDate() - offset);

        end = new Date(start);
        end.setDate(start.getDate() + 41);

    } else if (studyCalendarMode === "week") {

        start = new Date(date);

        const offset = (start.getDay() + 6) % 7;
        start.setDate(start.getDate() - offset);

        end = new Date(start);
        end.setDate(start.getDate() + 6);

    } else {

        start = new Date(date);
        end = new Date(date);

    }

    return {
        start: toISODate(start),
        end: toISODate(end)
    };
}


function getCalendarPlan(date) {

    return studyCalendarPlans.find(
        plan => plan.date === date
    )?.schedule || [];

}


async function renderStudyCalendar() {

    const container = $("#studyCalendarContent");
    const title = $("#studyCalendarTitle");

    if (!container || !title) return;

    container.classList.add("calendar-is-loading");

    $$(".calendar-view-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.calendarView === studyCalendarMode
        );
    });
    // فعال یا غیرفعال کردن انتخاب روزهای هفته

const weekdayButtons = document.querySelectorAll(
    ".study-calendar-weekdays button"
);

const selectedWeekday =
    (studyCalendarDate.getDay() + 6) % 7;

weekdayButtons.forEach(button => {

    const offset = Number(button.dataset.weekdayOffset);

    button.disabled = studyCalendarMode !== "day";

    button.classList.toggle(
        "selected",
        studyCalendarMode === "day" && offset === selectedWeekday
    );

    button.setAttribute(
        "aria-pressed",
        String(studyCalendarMode === "day" && offset === selectedWeekday)
    );

});
    const range = getCalendarDateRange();

    try {

        const data = await apiRequest(
            `/api/plans/range?start=${range.start}&end=${range.end}`
        );

        studyCalendarPlans = data.plans || [];

        const titleDate = new Date(
            studyCalendarDate.getFullYear(),
            studyCalendarDate.getMonth(),
            studyCalendarDate.getDate()
        );

        if (studyCalendarMode === "month") {

            title.textContent =
                new Intl.DateTimeFormat("fa-IR-u-ca-gregory", {
                    year: "numeric",
                    month: "long"
                }).format(titleDate);

            renderStudyCalendarMonth();

        } else if (studyCalendarMode === "week") {

            const start = new Date(range.start + "T12:00:00");
            const end = new Date(range.end + "T12:00:00");

            title.textContent =
                `${formatCalendarDate(toISODate(start))} تا ${formatCalendarDate(toISODate(end))}`;

            renderStudyCalendarAgenda(7);

        } else {

            title.textContent = formatCalendarDate(range.start);

            renderStudyCalendarAgenda(1);

        }
        container.classList.remove("calendar-is-loading");

animateStudyCalendarContent();

title.classList.remove("calendar-title-enter");
void title.offsetWidth;
title.classList.add("calendar-title-enter");
        } catch (error) {

        console.error("Study calendar error:", error);

        container.classList.remove("calendar-is-loading");

        container.innerHTML = `
            <div class="empty-state">
                دریافت برنامه‌ها ناموفق بود.
                <br>
                لطفاً دوباره تلاش کن.
            </div>
        `;

        animateStudyCalendarContent();

    }
}

function animateStudyCalendarContent() {

    const container = $("#studyCalendarContent");

    if (!container) return;

    container.classList.remove("calendar-content-enter");

    // آماده‌سازی مجدد انیمیشن
    void container.offsetWidth;

    container.classList.add("calendar-content-enter");
}

// نمای ماهانه

function renderStudyCalendarMonth() {

    const container = $("#studyCalendarContent");

    const range = getCalendarDateRange();
    const start = new Date(range.start + "T12:00:00");

    const today = toISODate(new Date());

    let html = '<div class="study-month-grid">';

    for (let i = 0; i < 42; i++) {

        const date = new Date(start);

        date.setDate(start.getDate() + i);

        const dateString = toISODate(date);

        const sessions = getCalendarPlan(dateString)
            .map((item, index) => ({
                ...item,
                originalIndex: index
            }))
            .filter(item => item.type === "study");

        const isCurrentMonth =
            date.getMonth() === studyCalendarDate.getMonth();

        html += `
            <div class="study-calendar-day
                ${isCurrentMonth ? "" : "other-month"}
                ${dateString === today ? "today" : ""}">

                <div class="study-calendar-day-number">
                    ${toPersianNumber(date.getDate())}
                </div>

                <div class="study-calendar-events">

                    ${sessions.slice(0, 3).map(item => `
                        <button
                            type="button"
                            class="study-calendar-event
                                ${item.completed ? "completed" : ""}"
                            data-action="open-calendar-session"
data-date="${dateString}"
data-index="${item.originalIndex}">

                            <span>
                                ${escapeHTML(item.name)}
                            </span>

                            <small>
                                ${minutesToTime(item.start)}
                            </small>

                        </button>
                    `).join("")}

                    ${sessions.length > 3 ? `
                        <span class="calendar-more">
                            +${toPersianNumber(sessions.length - 3)} جلسه دیگر
                        </span>
                    ` : ""}

                </div>

            </div>
        `;
    }

    html += "</div>";

    container.innerHTML = html;
}


// نمای هفتگی و روزانه

function renderStudyCalendarAgenda(dayCount) {

    const container = $("#studyCalendarContent");
    const range = getCalendarDateRange();

    const start = new Date(range.start + "T12:00:00");

    let html = `
        <div class="study-calendar-agenda
            ${dayCount === 1 ? "single-day" : ""}">
    `;

    for (let i = 0; i < dayCount; i++) {

        const date = new Date(start);
        date.setDate(start.getDate() + i);

        const dateString = toISODate(date);

        const sessions = getCalendarPlan(dateString)
            .map((item, index) => ({
                ...item,
                originalIndex: index
            }))
            .filter(item => item.type === "study")
            .sort((a, b) => a.start - b.start);

        html += `
            <div class="study-agenda-day">

                <div class="study-agenda-heading">
                    <strong>
                        ${new Intl.DateTimeFormat("fa-IR-u-ca-gregory", {
                            weekday: "long"
                        }).format(date)}
                    </strong>

                    <span>
                        ${formatCalendarDate(dateString)}
                    </span>
                </div>

                <div class="study-agenda-events">

                    ${sessions.length ? sessions.map(item => `
                        <button
    type="button"
    class="study-agenda-event ${item.completed ? "completed" : ""}"
    data-action="open-calendar-session"
    data-date="${dateString}"
    data-index="${item.originalIndex}">

                            <span class="agenda-event-time">
                                ${minutesToTime(item.start)}
                                تا
                                ${minutesToTime(item.end)}
                            </span>

                            <strong>
                                ${escapeHTML(item.name)}
                            </strong>

                            <small>
                                ${item.completed ? "تکمیل‌شده" : "شروع مطالعه"}
                            </small>

                        </button>
                    `).join("") : `
                        <div class="agenda-empty">
                            برنامه‌ای برای این روز ثبت نشده است.
                        </div>
                    `}

                </div>

            </div>
        `;
    }

    html += "</div>";

    container.innerHTML = html;
}


// تغییر حالت نمایش

function changeStudyCalendarView(mode) {

    if (!["month", "week", "day"].includes(mode)) return;

    studyCalendarMode = mode;

    renderStudyCalendar();
}


// انتخاب مستقیم یکی از روزهای هفته

function selectStudyCalendarWeekday(offset) {

    if (studyCalendarMode !== "day") return;

    const selectedDate = new Date(studyCalendarDate);

    // پیدا کردن دوشنبه همان هفته
    const mondayOffset = (selectedDate.getDay() + 6) % 7;

    selectedDate.setDate(
        selectedDate.getDate() - mondayOffset + offset
    );

    studyCalendarDate = selectedDate;

    renderStudyCalendar();
}

// اتصال کلیک به دکمه‌های روزهای هفته

document.addEventListener("click", function(event) {

    const weekdayButton = event.target.closest(
        ".study-calendar-weekdays button[data-weekday-offset]"
    );

    if (!weekdayButton) return;

    if (studyCalendarMode !== "day") return;

    const offset = Number(
        weekdayButton.dataset.weekdayOffset
    );

    if (!Number.isInteger(offset) || offset < 0 || offset > 6) {
        return;
    }

    selectStudyCalendarWeekday(offset);

});

// حرکت به بازه قبلی یا بعدی

function moveStudyCalendar(direction) {

    if (studyCalendarMode === "month") {

        studyCalendarDate.setMonth(
            studyCalendarDate.getMonth() + direction
        );

    } else if (studyCalendarMode === "week") {

        studyCalendarDate.setDate(
            studyCalendarDate.getDate() + (7 * direction)
        );

    } else {

        studyCalendarDate.setDate(
            studyCalendarDate.getDate() + direction
        );

    }

    renderStudyCalendar();
}


// بازگشت به امروز

function goToStudyCalendarToday() {

    studyCalendarDate = new Date();

    renderStudyCalendar();
}


// انتقال از تقویم به تایمر

async function openCalendarSession(date, index) {

    try {

        await loadSchedule(date);

        const dateInput = $("#scheduleDate");

        dateInput.value = date;

        const dateLabel = document.querySelector(
            '[data-calendar="scheduleDate"] .calendar-selected-date'
        );

        if (dateLabel) {
            dateLabel.textContent = formatCalendarDate(date);
        }

        showPage("schedule");

        const session = schedule[index];

        if (!session || session.type !== "study") {
            return;
        }

        if (session.completed) {

            alert("این جلسه قبلاً تکمیل شده است.");

            return;
        }

        selectSession(index);

        $("#scheduleList").scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (error) {

        console.error(error);

        alert("باز کردن جلسه با مشکل مواجه شد.");

    }
}
async function saveSettings() {

    const settings = {
        maxSession: Number($("#maxSession").value),
        breakTime: Number($("#breakTime").value),
        longBreakAfter: Number($("#longBreakAfter").value),
        longBreak: Number($("#longBreak").value)
    };

    await apiRequest("/api/settings", "PUT", {
        settings
    });
}

async function loadSettings() {

    const data = await apiRequest("/api/settings");

    $("#maxSession").value = data.settings.maxSession;
    $("#breakTime").value = data.settings.breakTime;
    $("#longBreakAfter").value = data.settings.longBreakAfter;
    $("#longBreak").value = data.settings.longBreak;
}

[
    "maxSession",
    "breakTime",
    "longBreakAfter",
    "longBreak"
].forEach(id => {

    $("#" + id).addEventListener("change", () => {

        saveSettings().catch(error => {
            console.error(error);
            alert("ذخیره تنظیمات ناموفق بود.");
        });

    });

});


// -------------------------
// HTML Security
// -------------------------

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}
function getSafeColor(color) {
    return colors.includes(color)
        ? color
        : "#A65F70";
}
// -------------------------
// Render Schedule
// -------------------------

function renderSchedule() {
    const container = $("#scheduleList");

    if (!schedule.length) {
        container.innerHTML =
            '<div class="empty-state">هنوز برنامه‌ای ایجاد نشده است.</div>';
        return;
    }

    container.innerHTML = schedule.map((item, index) => {
        if (item.type === "break") {
            return `
                <div class="break-session">
                    ☕ ${escapeHTML(item.name)} ||
                    ${minutesToTime(item.start)} تا
                    ${minutesToTime(item.end)}
                    (${item.duration} دقیقه)
                </div>
            `;
        }

        return `
            <div class="session ${item.completed ? "completed" : ""}">
                <div class="session-main">
                    <div class="session-color"
                        style="background:${getSafeColor(item.color)}">
                    </div>

                    <div>
                        <h4>
                            ${escapeHTML(item.name)}
                            ${item.skipped ? "رد شده" : item.completed ? "✓" : ""}
                        </h4>

                        <p>
                            ${minutesToTime(item.start)}
                            تا ${minutesToTime(item.end)}
                            · ${formatMinutes(item.duration)}
                        </p>
                    </div>
                </div>

                <div class="session-actions">
    <button
        type="button"
        class="start-session-btn"
        data-action="select-session"
        data-index="${index}"
        ${item.completed ? "disabled" : ""}>
        ${item.skipped ? "رد شده" : item.completed ? "تکمیل شده" : "شروع مطالعه"}
    </button>

    <button
        type="button"
        class="delete-session-btn"
        data-action="remove-schedule-session"
        data-index="${index}"
        title="حذف جلسه">
        حذف
    </button>
</div>
            </div>
        `;
    }).join("");
}
// حذف جلسه از برنامه
async function removeScheduleSession(index) {

    const session = schedule[index];

    if (!session || session.type !== "study") return;

    const confirmed = confirm(
        `آیا از حذف جلسه «${session.name}» مطمئنی؟`
    );

    if (!confirmed) return;

    // اگر تایمر همین جلسه فعال است، متوقف شود
    if (selectedSession === index) {
        clearInterval(timerInterval);
        timerRunning = false;
        selectedSession = null;
        remainingSeconds = 0;

        $("#timerSubject").textContent = "یک جلسه انتخاب کن";
        $("#timerStatus").textContent = "آماده شروع";
        $("#timerNote").textContent =
            "برای شروع، یک جلسه از برنامه انتخاب کن.";

        updateTimerDisplay();

    } else if (selectedSession > index) {
        selectedSession--;
    }

    // حذف خود جلسه
    schedule.splice(index, 1);

    // حذف استراحتی که درست قبل از این جلسه قرار داشته
    if (index > 0 && schedule[index - 1]?.type === "break") {

        schedule.splice(index - 1, 1);

        if (selectedSession !== null && selectedSession > index - 1) {
            selectedSession--;
        }
    }

    try {
        await saveSchedule();

        renderSchedule();
        renderDashboard();

    } catch (error) {
        console.error("خطا در حذف جلسه:", error);
        alert("حذف جلسه ذخیره نشد. لطفاً دوباره تلاش کن.");

        // در صورت خطای ذخیره، برنامه را دوباره از سرور دریافت کن
        await loadSchedule();
    }
}
// -------------------------
// Select Study Session
// -------------------------

function selectSession(index) {
    const session = schedule[index];

    if (session.completed) return;

    if (selectedSession !== null && timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;

        saveSchedule().catch(error => {
            console.error("خطا در ذخیره جلسه قبلی:", error);
        });
    }

    clearInterval(timerInterval);
    timerRunning = false;

    selectedSession = index;

    session.elapsedSeconds = Number(session.elapsedSeconds) || 0;

    remainingSeconds = Math.max(
        0,
        session.duration * 60 - session.elapsedSeconds
    );

    $("#timerSubject").textContent = session.name;
    $("#timerStatus").textContent = "آماده شروع";
    $("#timerNote").textContent = "جلسه مطالعه انتخاب شد.";

    updateTimerDisplay();
}
// -------------------------
// Timer
// -------------------------

function updateTimerDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    $("#timerDisplay").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function startTimer() {
    if (selectedSession === null) {
        alert("ابتدا یک جلسه مطالعه انتخاب کن.");
        return;
    }

    if (schedule[selectedSession].completed || timerRunning) return;

    if (remainingSeconds <= 0) {
        remainingSeconds = schedule[selectedSession].duration * 60;
    }

    timerRunning = true;

    $("#timerStatus").textContent = "در حال مطالعه";
    $("#timerNote").textContent = "با تمرکز ادامه بده! 💪";

    timerInterval = setInterval(() => {
        remainingSeconds--;

schedule[selectedSession].elapsedSeconds =
    (schedule[selectedSession].elapsedSeconds || 0) + 1;

updateTimerDisplay();
updateStudyProgress();
        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            timerRunning = false;

            schedule[selectedSession].completed = true;

            saveSchedule().catch(error => {
    console.error("خطا در ذخیره وضعیت جلسه:", error);
});

            $("#timerStatus").textContent = "جلسه تمام شد!";
            $("#timerNote").textContent =
                "آفرین! یک قدم به هدفت نزدیک‌تر شدی 🎉";

            renderSchedule();
            renderDashboard();

            alert("جلسه مطالعاتی تمام شد! 🎉");
        }
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    timerRunning = false;

    $("#timerStatus").textContent = "متوقف شده";
    $("#timerNote").textContent = "هر زمان آماده بودی ادامه بده.";

    saveSchedule().catch(error => {
        console.error("خطا در ذخیره زمان مطالعه:", error);
    });
}
// رد کردن جلسه مطالعه
async function skipSession() {

    if (selectedSession === null) {
        alert("ابتدا یک جلسه را انتخاب کن.");
        return;
    }

    const session = schedule[selectedSession];

    if (!session || session.completed) return;

    const confirmed = confirm(
        `آیا می‌خواهی جلسه «${session.name}» را رد کنی؟`
    );

    if (!confirmed) return;

    // متوقف کردن تایمر
    clearInterval(timerInterval);
    timerRunning = false;

    // ثبت وضعیت جلسه
    session.completed = true;
    session.skipped = true;

    // صفر کردن زمان باقی‌مانده
    remainingSeconds = 0;

    $("#timerStatus").textContent = "جلسه رد شد";
    $("#timerNote").textContent =
        "این جلسه به‌عنوان تکمیل‌شده ثبت شد.";

    updateTimerDisplay();

    try {
        await saveSchedule();

        renderSchedule();
        renderDashboard();

    } catch (error) {
        console.error("خطا در ثبت جلسه ردشده:", error);
        alert("ثبت وضعیت جلسه انجام نشد.");
    }
}
function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;

    if (selectedSession !== null) {
        schedule[selectedSession].elapsedSeconds = 0;

        remainingSeconds =
            schedule[selectedSession].duration * 60;
    } else {
        remainingSeconds = 0;
    }

    $("#timerStatus").textContent = "آماده شروع";

    $("#timerNote").textContent =
        "تایمر برای شروع دوباره آماده است.";

    updateTimerDisplay();
    updateStudyProgress();
    saveSchedule().catch(error => {
        console.error("خطا در بازنشانی جلسه:", error);
    });
}

// -------------------------
// Dashboard
// -------------------------

// =====================================
// CIRCULAR STUDY PROGRESS
// =====================================

function updateStudyProgress(studySessions = schedule.filter(
    s => s.type === "study"
)) {

    // مجموع زمان برنامه‌ریزی‌شده
    const totalSeconds = studySessions.reduce(
        (sum, session) => {
            return sum + (Number(session.duration) || 0) * 60;
        },
        0
    );

    // مجموع زمان واقعی مطالعه‌شده
    const studiedSeconds = studySessions.reduce(
        (sum, session) => {

            const elapsed = Number(session.elapsedSeconds) || 0;
            const planned = (Number(session.duration) || 0) * 60;

            return sum + Math.min(elapsed, planned);
        },
        0
    );

    // محاسبه درصد
    const percent = totalSeconds > 0
        ? Math.min(100, Math.round(
            (studiedSeconds / totalSeconds) * 100
        ))
        : 0;

    // محاسبه زمان مطالعه به دقیقه
    const studiedMinutes = Math.floor(studiedSeconds / 60);
    const totalMinutes = Math.round(totalSeconds / 60);

    // نمایش درصد
    const percentElement = document.getElementById(
        "studyProgressPercent"
    );

    if (percentElement) {
        percentElement.textContent =
            percent.toLocaleString("en-US") + "%";
    }

    // حرکت دایره
    const circle = document.getElementById(
        "studyProgressCircle"
    );

    if (circle) {
        const circumference = 301.59;

        const offset = circumference -
            (percent / 100) * circumference;

        circle.style.strokeDashoffset = offset;
    }

    // زمان واقعی مطالعه
    const totalStudyElement = document.getElementById(
        "totalStudy"
    );

    if (totalStudyElement) {
        totalStudyElement.textContent =
            formatMinutes(studiedMinutes);
    }

    // مجموع زمان برنامه
    const progressText = document.getElementById(
        "studyProgressText"
    );

    if (progressText) {
        progressText.textContent =
            `از ${formatMinutes(totalMinutes)} برنامه`;
    }
}



async function loadDashboardLeaderboard() {
    const container = document.getElementById("dashboardLeaderboard");
    if (!container) return;

    container.innerHTML = '<div class="leaderboard-loading">در حال دریافت رتبه‌بندی...</div>';

    try {
        const data = await apiRequest("/api/leaderboard");
        const users = Array.isArray(data.users) ? data.users : [];

        if (!users.length) {
    container.innerHTML = `
        <div class="leaderboard-empty">
            برای مشاهده رتبه‌بندی کاربران، وارد حساب کاربری خود شوید.
        </div>
    `;
    return;
}

        container.innerHTML = users.map((user, index) => {
            const rank = index + 1;
            const percent = Math.max(0, Math.min(100, Number(user.progressPercent) || 0));
            const rankClass = rank <= 3 ? ` leaderboard-rank-${rank}` : "";

            return `
                <article class="leaderboard-user">
                    <div class="leaderboard-user-top">
                        <span class="leaderboard-rank${rankClass}">${String(rank).padStart(2, "0")}</span>
                        <div class="leaderboard-user-info">
                            <strong>${escapeHTML(user.name || "کاربر StudyMate")}</strong>
                            <span>پیشرفت کلی</span>
                        </div>
                        <strong class="leaderboard-percent">${percent.toLocaleString("en-US")}%</strong>
                    </div>
                    <div class="leaderboard-progress-track" role="progressbar"
                         aria-label="درصد پیشرفت ${escapeHTML(user.name || "کاربر")}"
                         aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
                        <span style="width:${percent}%"></span>
                    </div>
                    <div class="leaderboard-metrics">
                        <span><b>${Number(user.completedTasks || 0).toLocaleString("fa-IR")}</b> کار انجام‌شده</span>
                        <span><b>${Number(user.studyHours || 0).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}</b> ساعت مطالعه</span>
                    </div>
                </article>
            `;
        }).join("");
    } catch (error) {
        console.error("Leaderboard error:", error);
        container.innerHTML = `
            <div class="leaderboard-empty">
                دریافت رتبه‌بندی ممکن نشد. کمی بعد دوباره تلاش کن.
            </div>
        `;
    }
}

function renderDashboard() {
    loadDashboardLeaderboard();

    const studySessions = schedule.filter(
        s => s.type === "study"
    );

    const total = studySessions.reduce(
        (sum, s) => sum + s.duration, 0
    );

    const completed = studySessions.filter(
    s => s.completed
);

const planned = studySessions.filter(
    s => !s.completed
);
updateStudyProgress(studySessions);

$("#completedCount").textContent = completed.length;
$("#sessionCount").textContent = planned.length;

    const container = $("#dashboardSchedule");

    if (!studySessions.length) {
        container.innerHTML = "هنوز برنامه‌ای نساخته‌ای!";
        return;
    }

    container.innerHTML = studySessions.slice(0, 4).map(s => `
        <div class="session ${s.completed ? "completed" : ""}">
            <div class="session-main">
                <div class="session-color"
                    style="background:${getSafeColor(s.color)}">
                </div>

                <div>
                    <h4>${escapeHTML(s.name)}</h4>
                    <p>
                        ${minutesToTime(s.start)}
                        · ${s.duration} دقیقه
                    </p>
                </div>
            </div>

           <span>
    ${s.skipped
        ? "رد شده"
        : s.completed
            ? "✓ انجام شد"
            : "در انتظار"}
</span>
        </div>
    `).join("");
}
// -------------------------
// Show Study Sessions Modal
// -------------------------

function showSessionsModal(isCompleted) {

    const studySessions = schedule.filter(
        s => s.type === "study"
    );

    const filteredSessions = studySessions.filter(
        s => s.completed === isCompleted
    );

    const title = isCompleted
        ? "جلسات تکمیل‌شده"
        : "جلسات برنامه‌ریزی‌شده";
    const dateLabel = selectedScheduleDate
    ? new Date(selectedScheduleDate + "T12:00:00")
        .toLocaleDateString("fa-IR")
    : "تاریخ نامشخص";
    let modal = $("#sessionsModal");

    if (!modal) {

        modal = document.createElement("div");
        modal.id = "sessionsModal";
        modal.className = "sessions-modal";

        document.body.appendChild(modal);

        modal.addEventListener("click", function(event) {

            if (
                event.target === modal ||
                event.target.closest("[data-close]")
            ) {
                modal.classList.remove("active");
            }

        });
    }

    const sessionsHTML = filteredSessions.length

        ? filteredSessions.map(session => `
            <div class="modal-session">

                <div class="modal-session-info">

                    <h4>${escapeHTML(session.name)}</h4>

                    <p>
                        ${minutesToTime(session.start)}
                        تا
                        ${minutesToTime(session.end)}
                    </p>

                </div>

                <div class="modal-session-duration">
    ${session.skipped
        ? `رد شده · مدت مطالعه ثبت‌شده:
           ${formatMinutes(
               Math.ceil((session.elapsedSeconds || 0) / 60)
           )}`
        : isCompleted
            ? `مدت مطالعه:
               ${formatMinutes(
                   Math.ceil((session.elapsedSeconds || 0) / 60)
               )}`
            : `زمان برنامه:
               ${formatMinutes(session.duration)}`
    }
</div>

            </div>
        `).join("")

        : `
            <div class="empty-state">
                ${isCompleted
                    ? "هنوز جلسه‌ای را تکمیل نکرده‌ای."
                    : "جلسه برنامه‌ریزی‌شده‌ای باقی نمانده است."
                }
            </div>
        `;

    modal.innerHTML = `
        <div class="sessions-modal-content">

            <div class="sessions-modal-header">

    <div>
        <h3>${title}</h3>
        <p class="sessions-modal-date">
            برنامه مربوط به ${dateLabel}
        </p>
    </div>

                <button
                    type="button"
                    class="modal-close"
                    data-close>
                    ×
                </button>

            </div>

            <div class="sessions-modal-list">
                ${sessionsHTML}
            </div>

            <div class="sessions-modal-footer">
                تعداد جلسات: ${filteredSessions.length}
            </div>

        </div>
    `;

    modal.classList.add("active");
}


// =====================================
// DAILY STUDY PROGRESS CHART
// =====================================

async function showStudyProgressModal() {

    let modal = document.querySelector("#sessionsModal");

if (!modal) {

    modal = document.createElement("div");
    modal.id = "sessionsModal";
    modal.className = "sessions-modal";

    document.body.appendChild(modal);

    modal.addEventListener("click", function(event) {

        if (
            event.target === modal ||
            event.target.closest?.("[data-close]")
        ) {
            modal.classList.remove("active");
        }

    });
}

    modal.innerHTML = `
        <div class="sessions-modal-content study-chart-modal">

            <div class="sessions-modal-header">
                <div>
                    <h3>روند مطالعه روزانه</h3>
                    <p class="sessions-modal-date">
                        آمار ۷ روز اخیر
                    </p>
                </div>

                <button
                    type="button"
                    class="modal-close"
                    data-close>
                    ×
                </button>
            </div>

            <div class="study-chart-summary">
                <span>مجموع زمان مطالعه در این هفته</span>
                <strong id="weeklyStudyTotal">در حال محاسبه...</strong>
            </div>

            <div class="study-chart-container" id="studyChartContainer">
                <p class="empty-state">در حال دریافت اطلاعات...</p>
            </div>

            <div class="sessions-modal-footer">
                مدت زمان مطالعه‌شده در هر روز
            </div>

        </div>
    `;

    modal.classList.add("active");

    try {

        const dailyData = [];
        const today = selectedScheduleDate || new Date().toLocaleDateString("en-CA");

        const [year, month, day] = today.split("-").map(Number);

        const baseDate = new Date(year, month - 1, day);

        for (let i = 6; i >= 0; i--) {

            const date = new Date(baseDate);

            date.setDate(date.getDate() - i);

            const dateString = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");

            let seconds = 0;

            try {

                const result = await apiRequest(
                    `/api/plans/${dateString}`
                );

                const sessions = result.schedule || [];

                seconds = sessions
                    .filter(session => session.type === "study")
                    .reduce((sum, session) => {

                        return sum + Math.max(
                            0,
                            Number(session.elapsedSeconds) || 0
                        );

                    }, 0);

                // اگر روز جاری باشد، زمان فعلی حافظه را هم لحاظ کن
                if (dateString === selectedScheduleDate) {

                    seconds = Math.max(
                        seconds,
                        schedule
                            .filter(session => session.type === "study")
                            .reduce((sum, session) => {
                                return sum +
                                    (Number(session.elapsedSeconds) || 0);
                            }, 0)
                    );
                }

            } catch (error) {

                console.error(
                    "خطا در دریافت اطلاعات روز:",
                    dateString,
                    error
                );

            }

            dailyData.push({
                date: dateString,
                seconds,
                hours: seconds / 3600,
                label: date.toLocaleDateString("fa-IR", {
                    weekday: "short"
                })
            });

        }

        const totalSeconds = dailyData.reduce(
            (sum, item) => sum + item.seconds,
            0
        );

        const totalHours = (totalSeconds / 3600).toFixed(1);

        const totalElement = document.querySelector("#weeklyStudyTotal");

        
if (totalElement) {
    totalElement.textContent = `${totalHours} ساعت`;
}

// اگر هنوز زمان مطالعه‌ای ثبت نشده
if (totalSeconds === 0) {

    const container = document.querySelector("#studyChartContainer");

    if (container) {
        container.innerHTML = `
            <div class="study-chart-empty">

                <div class="study-chart-empty-icon">
                    <span>📊</span>
                </div>

                <h4>هنوز نموداری برای نمایش نداریم!</h4>

                <p>
                    وقتی اولین جلسه مطالعه‌ات رو ثبت کنی،
                    روند پیشرفتت اینجا نمایش داده می‌شه.
                </p>

                <div class="study-chart-empty-hint">
                    <span>✦</span>
                    اولین قدم رو بردار؛ پیشرفتت رو اینجا دنبال کن.
                </div>

            </div>
        `;
    }

    return;
}

// اگر اطلاعات مطالعه وجود دارد، نمودار واقعی نمایش داده شود
drawStudyChart(dailyData);


    } catch (error) {

        console.error("خطا در ساخت نمودار:", error);

        const container = document.querySelector("#studyChartContainer");

        if (container) {
            container.innerHTML = `
                <p class="empty-state">
                    دریافت آمار مطالعه با مشکل مواجه شد.
                </p>
            `;
        }

    }
}


// رسم نمودار خطی

function drawStudyChart(data) {

    const container = document.querySelector("#studyChartContainer");

    if (!container) return;

    const width = 620;
    const height = 260;

    const paddingLeft = 48;
    const paddingRight = 20;
    const paddingTop = 25;
    const paddingBottom = 45;

    const maxValue = Math.max(
        1,
        ...data.map(item => item.hours)
    );

    const roundedMax = Math.ceil(maxValue);

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    const points = data.map((item, index) => {

        const x = paddingLeft +
            (index / Math.max(1, data.length - 1)) * chartWidth;

        const y = paddingTop +
            chartHeight -
            (item.hours / roundedMax) * chartHeight;

        return {
            x,
            y,
            ...item
        };

    });

    const linePoints = points
        .map(point => `${point.x},${point.y}`)
        .join(" ");

    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];

    const areaPath = `
        M ${firstPoint.x} ${paddingTop + chartHeight}
        L ${linePoints}
        L ${lastPoint.x} ${paddingTop + chartHeight}
        Z
    `;

    const gridLines = Array.from({ length: 5 }, (_, i) => {

        const value = roundedMax * (4 - i) / 4;

        const y = paddingTop + (chartHeight / 4) * i;

        return `
            <line
                x1="${paddingLeft}"
                y1="${y}"
                x2="${width - paddingRight}"
                y2="${y}"
                stroke="#DDAEAD"
                stroke-opacity=".3"
                stroke-dasharray="4 5"
            />

            <text
                x="${paddingLeft - 10}"
                y="${y + 4}"
                text-anchor="end"
                fill="#A65F70"
                font-size="11">
                ${Number(value.toFixed(1))}
            </text>
        `;

    }).join("");

    const labels = points.map(point => `
        <text
            x="${point.x}"
            y="${height - 13}"
            text-anchor="middle"
            fill="#713B4B"
            font-size="11">
            ${point.label}
        </text>
    `).join("");

    const circles = points.map(point => `
        <circle
            cx="${point.x}"
            cy="${point.y}"
            r="5"
            fill="#F7EEE5"
            stroke="#A65F70"
            stroke-width="3">

            <title>
                ${point.label}: ${point.hours.toFixed(2)} ساعت
            </title>

        </circle>
    `).join("");

    container.innerHTML = `
        <svg
            viewBox="0 0 ${width} ${height}"
            class="study-line-chart"
            role="img"
            aria-label="نمودار ساعات مطالعه در هفت روز اخیر">

            <defs>
                <linearGradient
                    id="studyChartFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1">

                    <stop
                        offset="0%"
                        stop-color="#DDAEAD"
                        stop-opacity=".45"/>

                    <stop
                        offset="100%"
                        stop-color="#DDAEAD"
                        stop-opacity=".02"/>

                </linearGradient>
            </defs>

            ${gridLines}

            <path
                d="${areaPath}"
                fill="url(#studyChartFill)"/>

            <polyline
                points="${linePoints}"
                fill="none"
                stroke="#A65F70"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                class="study-chart-line"/>

            ${circles}
            ${labels}

        </svg>

        <p class="study-chart-axis-label">
            ساعت مطالعه
        </p>
    `;
}

// بستن پنجره با کلید Escape

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        const modal = $("#sessionsModal");

        if (modal) {
            modal.classList.remove("active");
        }

    }

});
// Click on dashboard statistics

const completedCard = $("#completedCount").closest(".stat-card");
const plannedCard = $("#sessionCount").closest(".stat-card");
const studyTimeCard = $("#totalStudy").closest(".stat-card");

studyTimeCard.style.cursor = "pointer";

studyTimeCard.addEventListener("click", function() {
    showStudyProgressModal();
});
completedCard.addEventListener("click", function() {
    showSessionsModal(true);
});

plannedCard.addEventListener("click", function() {
    showSessionsModal(false);
});
completedCard.style.cursor = "pointer";
plannedCard.style.cursor = "pointer";

// -------------------------
// AI Chat Demo
// -------------------------

$("#chatForm").addEventListener("submit", event => {
    event.preventDefault();

    const input = $("#chatInput");
    const text = input.value.trim();

    if (!text) return;

    sendMessage(text);
    input.value = "";
});

function quickMessage(text) {
    sendMessage(text);
}


function addChatMessage(role, content) {

    const messages = $("#chatMessages");

    const element = document.createElement("div");

    element.className =
        role === "user"
            ? "chat-message user"
            : "chat-message bot";

    element.textContent = content;

    messages.appendChild(element);

    messages.scrollTop = messages.scrollHeight;
}

async function sendMessage(text) {

    try {

        addChatMessage("user", text);

        await apiRequest("/api/chat", "POST", {
            role: "user",
            content: text
        });

        const answer = getAIResponse(text);

        await new Promise(resolve => setTimeout(resolve, 700));

        addChatMessage("assistant", answer);

        await apiRequest("/api/chat", "POST", {
            role: "assistant",
            content: answer
        });

    } catch (error) {

        console.error(error);

        alert("ذخیره گفت‌وگو ناموفق بود.");

    }
}

async function loadChatHistory() {

    const data = await apiRequest("/api/chat");

    const messages = $("#chatMessages");

    messages.innerHTML = "";

    data.messages.forEach(message => {

        addChatMessage(message.role, message.content);

    });
}


// Demo AI responses

function getAIResponse(text) {
    const question = text.toLowerCase();

    if (question.includes("تمرکز")) {
        return `برای افزایش تمرکز:

۱. گوشی را از خودت دور کن.
۲. برای هر جلسه یک هدف مشخص تعیین کن.
۳. بین جلسات استراحت کوتاه داشته باش.
۴. از جلسات کوتاه شروع کن.

به‌تدریج زمان مطالعه را افزایش بده.`;
    }

    if (question.includes("امتحان")) {
        return `برای برنامه‌ریزی امتحانات:

۱. تاریخ امتحانات را مشخص کن.
۲. درس‌ها را اولویت‌بندی کن.
۳. برای مرور و تمرین زمان جدا بگذار.
۴. شب قبل امتحان مرور سبک داشته باش.

اگر تاریخ امتحاناتت را بگویی، بهتر راهنمایی‌ات می‌کنم.`;
    }

    if (
        question.includes("عقب") ||
        question.includes("عقب افت")
    ) {
        return `نگران عقب‌افتادگی نباش!

۱. مباحث باقی‌مانده را فهرست کن.
۲. موارد مهم‌تر را اولویت‌بندی کن.
۳. حجم مطالعه روزانه را واقع‌بینانه تعیین کن.
۴. برای جبران عقب‌افتادگی زمان اختصاص بده.

قرار نیست همه چیز را یک‌روزه جبران کنی.`;
    }

    if (question.includes("استراحت")) {
        return `استراحت بخشی از برنامه مطالعه است!

- کمی از میز فاصله بگیر.
- آب بنوش.
- کمی راه برو.
- به چشم‌هایت استراحت بده.

زمان استراحت را متناسب با تمرکز خودت تنظیم کن.`;
    }

    if (question.includes("برنامه")) {
        return `برای ساخت برنامه مناسب، باید ساعات آزاد، درس‌ها، اولویت‌ها و حجم مطالعه مشخص باشند.

از بخش برنامه‌ریزی می‌توانی این اطلاعات را وارد کنی و برنامه روزانه بگیری.`;
    }

    return `سؤال خوبی پرسیدی! 😊

برای اینکه بهتر راهنمایی‌ات کنم، کمی بیشتر درباره شرایطت توضیح بده.

مثلاً:
- چه درس‌هایی داری؟
- چقدر زمان آزاد داری؟
- هدفت چیست؟

با هم می‌توانیم راهکار مناسب پیدا کنیم.`;
}

// -------------------------
// User Profile
// -------------------------

function renderUserProfile(user) {

    const loginButton = $("#loginButton");
    const userProfile = $("#userProfile");

    const avatarLetter = $("#avatarLetter");
    const profileName = $("#profileName");
    const profileEmail = $("#profileEmail");

    const name = user.name || "کاربر";
    const email = user.email || "";

    loginButton.hidden = true;
    userProfile.hidden = false;

    avatarLetter.textContent = name.trim().charAt(0).toUpperCase();

    profileName.textContent = name;
    profileEmail.textContent = email; 
    $("#headerUserName").textContent = user.name || "کاربر";
}


// -------------------------
// Profile Menu
// -------------------------

const avatarButton = $("#avatarButton");
const profileMenu = $("#profileMenu");

avatarButton.addEventListener("click", () => {

    const isOpen = !profileMenu.hidden;

    profileMenu.hidden = isOpen;

    avatarButton.setAttribute(
        "aria-expanded",
        String(!isOpen)
    );

});

document.addEventListener("click", event => {

    const profileArea = $("#profileArea");

    if (!profileArea.contains(event.target)) {

        profileMenu.hidden = true;

        avatarButton.setAttribute(
            "aria-expanded",
            "false"
        );

    }

});


// -------------------------
// Logout
// -------------------------

$("#logoutButton").addEventListener("click", async () => {

    try {

        await apiRequest("/api/logout", "POST");

        window.location.href = "/";

    } catch (error) {

        console.error(error);

        alert("خروج از حساب انجام نشد.");

    }

});

// =================================
// STUDYMATE - CUSTOM CALENDARS
// =================================

const calendarStates = {};

const calendarWeekdays = [
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
    "شنبه",
    "یکشنبه"
];

function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function toPersianNumber(number) {
    return new Intl.NumberFormat("fa-IR").format(number);
}

function formatCalendarDate(dateString) {
    if (!dateString) return "انتخاب تاریخ";

    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(year, month - 1, day);

    return new Intl.DateTimeFormat("fa-IR-u-ca-gregory", {
        year: "numeric",
        month: "long",
        day: "numeric"
    }).format(date);
}

function initializeCalendar(inputId) {
    const input = document.getElementById(inputId);
    const wrapper = document.querySelector(
        `[data-calendar="${inputId}"]`
    );

    if (!input || !wrapper) return;

    const popup = wrapper.querySelector(".calendar-popup");

    calendarStates[inputId] = {
        month: new Date(
            input.value
                ? input.value + "T12:00:00"
                : new Date()
        )
    };

    const selectedDateLabel = wrapper.querySelector(
        ".calendar-selected-date"
    );

    function updateSelectedLabel() {
        selectedDateLabel.textContent =
            formatCalendarDate(input.value);
    }

    async function renderCalendar() {
        const state = calendarStates[inputId];
        const year = state.month.getFullYear();
        const month = state.month.getMonth();

        const monthDate = new Date(year, month, 1);

        popup.querySelector(".calendar-month").textContent =
            new Intl.DateTimeFormat("fa-IR-u-ca-gregory", {
                year: "numeric",
                month: "long"
            }).format(monthDate);

        const weekdaysContainer =
            popup.querySelector(".calendar-weekdays");

        const daysContainer =
            popup.querySelector(".calendar-days");

        weekdaysContainer.innerHTML = calendarWeekdays
            .map(day => `<span>${day.slice(0, 1)}</span>`)
            .join("");

        daysContainer.innerHTML = "";

        // شروع هفته از دوشنبه
        const firstDay = new Date(year, month, 1).getDay();
        const offset = (firstDay + 6) % 7;

        const daysInMonth =
            new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < offset; i++) {
            const empty = document.createElement("span");
            daysContainer.appendChild(empty);
        }

        const today = toISODate(new Date());

        const dateButtons = [];

        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateString = toISODate(date);

            const button = document.createElement("button");
            button.type = "button";
            button.textContent = toPersianNumber(day);
            button.dataset.date = dateString;

            if (dateString === input.value) {
                button.classList.add("selected");
            }

            if (dateString === today) {
                button.classList.add("today");
            }

            button.addEventListener("click", () => {
                input.value = dateString;

                input.dispatchEvent(
                    new Event("change", { bubbles: true })
                );

                updateSelectedLabel();
                popup.classList.remove("active");
            });

            daysContainer.appendChild(button);
            dateButtons.push(button);
        }

        // بررسی روزهایی که برنامه ذخیره‌شده دارند
        // دریافت روزهای دارای برنامه با یک درخواست
try {
    const response = await fetch(
        `/api/plans/month/${year}/${String(month + 1).padStart(2, "0")}`,
        { credentials: "same-origin" }
    );

    if (!response.ok) {
        throw new Error("دریافت روزهای برنامه‌دار ناموفق بود.");
    }

    const data = await response.json();
    const plannedDates = new Set(data.dates || []);

    dateButtons.forEach(button => {
        if (plannedDates.has(button.dataset.date)) {
            button.classList.add("has-plan");
        }
    });

} catch (error) {
    console.warn("Calendar markers error:", error);
}
    }

    wrapper.querySelector(
        `[data-calendar-toggle="${inputId}"]`
    ).addEventListener("click", async () => {
        const isOpen = popup.classList.contains("active");

        document.querySelectorAll(".calendar-popup.active")
            .forEach(item => item.classList.remove("active"));

        if (!isOpen) {
            popup.classList.add("active");
            await renderCalendar();
        }
    });

    wrapper.querySelector(
        `[data-calendar-prev="${inputId}"]`
    ).addEventListener("click", () => {
        calendarStates[inputId].month = new Date(
    calendarStates[inputId].month.getFullYear(),
    calendarStates[inputId].month.getMonth() - 1,
    1
);

        renderCalendar();
    });

    wrapper.querySelector(
        `[data-calendar-next="${inputId}"]`
    ).addEventListener("click", () => {
        calendarStates[inputId].month = new Date(
    calendarStates[inputId].month.getFullYear(),
    calendarStates[inputId].month.getMonth() + 1,
    1
);

        renderCalendar();
    });

    input.addEventListener("change", updateSelectedLabel);

    updateSelectedLabel();
}

// بستن تقویم با کلیک بیرون از آن
document.addEventListener("click", event => {
    if (!event.target.closest(".custom-calendar")) {
        document.querySelectorAll(".calendar-popup.active")
            .forEach(popup => popup.classList.remove("active"));
    }
});

// -------------------------
// Initial Load
// -------------------------

const today = new Date().toLocaleDateString("en-CA");

$("#studyDate").value = today;
$("#scheduleDate").value = today;

initializeCalendar("studyDate");
initializeCalendar("scheduleDate");
initializeCalendar("taskDeadline");

selectedScheduleDate = today;

$("#scheduleDate").addEventListener("change", () => {

    loadSchedule($("#scheduleDate").value).catch(error => {
        console.error(error);
        alert("دریافت برنامه ناموفق بود.");
    });

});


async function initializeApp() {

    try {

        const response = await fetch("/api/me", {
            credentials: "same-origin"
        });

        if (response.status === 401) {

            // کاربر وارد حساب نشده؛ حالت مهمان
            isGuestMode = true;

            $("#loginButton").hidden = false;
            $("#userProfile").hidden = true;

        } else if (response.ok) {

            // کاربر وارد حساب شده است
            const data = await response.json();
            const user = data.user || data;

            isGuestMode = false;

            renderUserProfile(user);

        } else {

            throw new Error("بررسی وضعیت حساب کاربری ناموفق بود.");

        }

        // بارگذاری اطلاعات متناسب با نوع کاربر
        await loadSettings();
        await loadSchedule();
        await loadChatHistory();
        await loadTasks();

        updateTimerDisplay();

    } catch (error) {

        console.error("StudyMate initialization error:", error);

        alert("ارتباط با سرور برقرار نشد. لطفاً سرور را بررسی و صفحه را دوباره بارگذاری کنید.");

    }

}

initializeApp();


/* =================================
   STUDYMATE - INTERACTIVE 3D BACKGROUND
================================= */

(function () {

    const root = document.documentElement;

    let animationFrame = null;

    window.addEventListener("pointermove", function (event) {

        if (animationFrame) {
            cancelAnimationFrame(animationFrame);
        }

        animationFrame = requestAnimationFrame(function () {

            const x = (event.clientX / window.innerWidth) * 100;
            const y = (event.clientY / window.innerHeight) * 100;

            root.style.setProperty("--pointer-x", x + "%");
            root.style.setProperty("--pointer-y", y + "%");

        });

    });

})();


// =====================================
// STUDYMATE - WELCOME SCREEN
// =====================================

const welcomeScreen = document.getElementById("welcomeScreen");

const welcomeAlreadySeen =
    sessionStorage.getItem("studymateWelcomeSeen") === "true";

// اگر کاربر قبلاً وارد داشبورد شده، Welcome نمایش داده نشود
if (welcomeScreen && welcomeAlreadySeen) {
    welcomeScreen.remove();
    document.body.style.overflow = "";
}

// ورود به داشبورد
function enterStudyMate() {

    if (!welcomeScreen || welcomeScreen.classList.contains("leaving")) {
        return;
    }

    // ذخیره وضعیت ورود کاربر
    sessionStorage.setItem("studymateWelcomeSeen", "true");

    welcomeScreen.classList.add("leaving");

    document.body.style.overflow = "";

    setTimeout(() => {
        welcomeScreen.remove();
    }, 1200);
}

// کلیک در هر نقطه از صفحه
welcomeScreen?.addEventListener("click", enterStudyMate);

// پشتیبانی از کیبورد
welcomeScreen?.addEventListener("keydown", function(event) {

    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        enterStudyMate();
    }

});

// جلوگیری از اسکرول پشت صفحه Welcome
if (welcomeScreen && !welcomeAlreadySeen) {
    document.body.style.overflow = "hidden";
}

/* =====================================
   STUDYMATE - TO-DO TASK MANAGEMENT
===================================== */

let userTasks = [];
let activeTaskFilter = "all";

const priorityNames = {
    high: "زیاد",
    medium: "متوسط",
    low: "کم"
};

async function loadTasks() {
    try {
        const data = await apiRequest("/api/tasks");
        userTasks = Array.isArray(data.tasks) ? data.tasks : [];

        renderTasks();
        renderDashboardDeadlines();

    } catch (error) {
        console.error("Tasks loading failed:", error);

        const list = document.getElementById("tasksList");

        if (list) {
            list.innerHTML = '<p class="empty-state">دریافت فهرست وظایف ناموفق بود.</p>';
        }
    }
}

function formatTaskDate(dateString) {
    if (!dateString) return "تاریخ نامشخص";

    return new Date(dateString + "T12:00:00")
        .toLocaleDateString("fa-IR");
}

function taskRemainingText(dateString) {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const due = new Date(dateString + "T00:00:00");
    const diff = Math.round((due - now) / 86400000);

    if (diff < 0) return `${Math.abs(diff)} روز از موعد گذشته`;
    if (diff === 0) return "امروز موعد تحویل";
    if (diff === 1) return "فردا موعد تحویل";

    return `${diff} روز تا ددلاین`;
}

function renderTasks() {
    const list = document.getElementById("tasksList");
    const total = document.getElementById("taskTotal");

    if (!list) return;

    const pendingCount = userTasks.filter(task => !task.completed).length;

    if (total) {
        total.textContent = `${pendingCount.toLocaleString("fa-IR")} کار باقی‌مانده`;
    }

    const filtered = userTasks.filter(task => {
        if (activeTaskFilter === "pending") return !task.completed;
        if (activeTaskFilter === "completed") return task.completed;

        return true;

    }).sort((a, b) => a.deadline.localeCompare(b.deadline));

    if (!filtered.length) {
        list.innerHTML = `
            <div class="deadlines-empty">
                <div class="deadlines-empty-icon">📝</div>
                <p>هنوز کاری ثبت نکرده‌ای.</p>
                <small>از فرم کنار صفحه برای افزودن یک کار جدید استفاده کن.</small>
            </div>
        `;
        return;
    }

    list.innerHTML = filtered.map(task => `
        <article class="task-item priority-${task.priority} ${task.completed ? "completed" : ""}">

            <span class="task-priority-bar" aria-hidden="true"></span>

            <div class="task-item-main">

                <h4 class="task-item-title">
                    ${escapeHTML(task.title)}
                </h4>

                ${task.description ? `
                    <p class="task-item-description">
                        ${escapeHTML(task.description)}
                    </p>
                ` : ""}

                <div class="task-item-meta">

                    <span class="task-priority-label">
                        اولویت ${priorityNames[task.priority] || "متوسط"}
                    </span>

                    <span>📅 ${formatTaskDate(task.deadline)}</span>

                    <span class="${!task.completed && task.deadline < new Date().toLocaleDateString("en-CA") ? "task-due-overdue" : ""}">
                        ${task.completed ? "تکمیل‌شده" : taskRemainingText(task.deadline)}
                    </span>

                </div>
            </div>

            <div class="task-item-actions">

                <div class="task-item-actions">

    <div class="task-item-actions">

    <button class="task-action" type="button"
        data-action="toggle-task-completed"
        data-task-id="${task.id}"
        data-completed="${!task.completed}">
        ${task.completed ? "بازگردانی" : "انجام شد ✓"}
    </button>

    <button class="task-action" type="button"
        data-action="edit-task"
        data-task-id="${task.id}">
        ویرایش
    </button>

    <button class="task-action delete" type="button"
        data-action="delete-task"
        data-task-id="${task.id}">
        حذف
    </button>

</div>
</div>

            </div>
        </article>
    `).join("");
}

function renderDashboardDeadlines() {
    const list = document.getElementById("dashboardDeadlines");
    const count = document.getElementById("dashboardDeadlineCount");

    if (!list || !count) return;

    const pending = userTasks
        .filter(task => !task.completed)
        .sort((a, b) => a.deadline.localeCompare(b.deadline));

    count.textContent = pending.length.toLocaleString("fa-IR");

    if (!pending.length) {
        list.innerHTML = `
            <div class="deadlines-empty">
                <div class="deadlines-empty-icon">🗓️</div>
                <p>هنوز کاری ثبت نکرده‌ای.</p>
                <small>
                    کارهایت را به فهرست وظایف اضافه کن
                    تا نزدیک‌ترین ددلاین‌ها اینجا نمایش داده شوند.
                </small>
            </div>
        `;
        return;
    }

    list.innerHTML = pending.slice(0, 3).map(task => `
        <article class="task-item priority-${task.priority}">
            <span class="task-priority-bar" aria-hidden="true"></span>

            <div class="task-item-main">
                <h4 class="task-item-title">
                    ${escapeHTML(task.title)}
                </h4>

                <div class="task-item-meta">
                    <span class="task-priority-label">
                        ${priorityNames[task.priority]}
                    </span>

                    <span>📅 ${formatTaskDate(task.deadline)}</span>

                    <span>${taskRemainingText(task.deadline)}</span>
                </div>
            </div>
        </article>
    `).join("");
}

function resetTaskForm() {
    const form = document.getElementById("taskForm");

    if (!form) return;

    form.reset();

    document.getElementById("taskId").value = "";
    document.getElementById("taskFormHeading").textContent = "افزودن کار جدید";
    document.getElementById("saveTaskButton").textContent = "ثبت کار";
    document.getElementById("cancelTaskEdit").hidden = true;
    document.getElementById("taskFormMessage").textContent = "";
    document.getElementById("taskPriority").value = "medium";
}

async function saveTask(event) {
    event.preventDefault();

    const id = document.getElementById("taskId").value;

    const payload = {
        title: document.getElementById("taskTitle").value.trim(),
        description: document.getElementById("taskDescription").value.trim(),
        priority: document.getElementById("taskPriority").value,
        deadline: document.getElementById("taskDeadline").value
    };

    const message = document.getElementById("taskFormMessage");

    try {
        await apiRequest(
            id ? `/api/tasks/${id}` : "/api/tasks",
            id ? "PUT" : "POST",
            payload
        );

        await loadTasks();
        resetTaskForm();

        message.textContent = id
            ? "تغییرات ذخیره شد."
            : "کار جدید با موفقیت ثبت شد.";

    } catch (error) {
        message.textContent = error.message || "ذخیره کار ناموفق بود.";
    }
}

function editTask(id) {
    const task = userTasks.find(item => item.id === id);

    if (!task) return;

    document.getElementById("taskId").value = task.id;
    document.getElementById("taskTitle").value = task.title;
    document.getElementById("taskDescription").value = task.description || "";
    document.getElementById("taskPriority").value = task.priority;
    document.getElementById("taskDeadline").value = task.deadline;

    document.getElementById("taskFormHeading").textContent = "ویرایش کار";
    document.getElementById("saveTaskButton").textContent = "ذخیره تغییرات";
    document.getElementById("cancelTaskEdit").hidden = false;

    document.getElementById("taskForm").scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

async function toggleTaskCompleted(id, completed) {
    try {
        await apiRequest(
            `/api/tasks/${id}/complete`,
            "PATCH",
            { completed }
        );

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}

async function deleteTask(id) {
    if (!confirm("از حذف این کار مطمئنی؟")) return;

    try {
        await apiRequest(`/api/tasks/${id}`, "DELETE");

        await loadTasks();

        if (Number(document.getElementById("taskId").value) === id) {
            resetTaskForm();
        }

    } catch (error) {
        alert(error.message);
    }
}

document.getElementById("taskForm")?.addEventListener("submit", saveTask);

document.getElementById("cancelTaskEdit")?.addEventListener(
    "click",
    resetTaskForm
);

document.querySelectorAll(".task-filter").forEach(button => {
    button.addEventListener("click", () => {

        activeTaskFilter = button.dataset.filter;

        document.querySelectorAll(".task-filter").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderTasks();
    });
});
// Open tasks page by clicking the dashboard deadlines card

const deadlinesCard = document.getElementById("dashboardDeadlinesCard");

if (deadlinesCard) {

    deadlinesCard.addEventListener("click", () => {
        showPage("tasks");
    });

    deadlinesCard.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            showPage("tasks");
        }
    });

}
