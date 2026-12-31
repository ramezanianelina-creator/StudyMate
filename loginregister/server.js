require("dotenv").config();

const path = require("path");
const crypto = require("crypto");
const express = require("express");
const session = require("express-session");
const BetterSQLite = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";
if (isProduction) {
    app.set("trust proxy", 1);
}
if (isProduction && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) {
  throw new Error("در محیط production یک SESSION_SECRET تصادفی و حداقل ۳۲ کاراکتری تنظیم کنید.");
}

app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
const dbPath = process.env.DB_PATH || path.join(__dirname, "users.db");

const db = new BetterSQLite(dbPath);

db.pragma("journal_mode = WAL");

// فعال‌سازی کلیدهای خارجی
db.pragma("foreign_keys = ON");

// Custom SQLite session store using better-sqlite3
class SQLiteSessionStore extends session.Store {
    constructor(database) {
        super();

        this.db = database;

        this.db.exec(`
            CREATE TABLE IF NOT EXISTS user_sessions (
                sid TEXT PRIMARY KEY,
                sess TEXT NOT NULL,
                expires INTEGER
            );

            CREATE INDEX IF NOT EXISTS idx_user_sessions_expires
            ON user_sessions(expires);
        `);

        this.getStatement = this.db.prepare(`
            SELECT sess, expires
            FROM user_sessions
            WHERE sid = ?
        `);

        this.setStatement = this.db.prepare(`
            INSERT INTO user_sessions (sid, sess, expires)
            VALUES (?, ?, ?)
            ON CONFLICT(sid) DO UPDATE SET
                sess = excluded.sess,
                expires = excluded.expires
        `);

        this.destroyStatement = this.db.prepare(`
            DELETE FROM user_sessions WHERE sid = ?
        `);

        this.touchStatement = this.db.prepare(`
            UPDATE user_sessions
            SET expires = ?
            WHERE sid = ?
        `);

        this.deleteExpiredStatement = this.db.prepare(`
            DELETE FROM user_sessions
            WHERE expires IS NOT NULL AND expires <= ?
        `);

        this.deleteExpiredStatement.run(Date.now());

        // Remove expired sessions every 15 minutes.
        this.cleanupTimer = setInterval(() => {
            try {
                this.deleteExpiredStatement.run(Date.now());
            } catch (error) {
                console.error("Session cleanup error:", error);
            }
        }, 15 * 60 * 1000);

        this.cleanupTimer.unref();
    }

    get(sid, callback) {
        try {
            const row = this.getStatement.get(sid);

            if (!row) {
                return callback(null, null);
            }

            if (row.expires !== null && row.expires <= Date.now()) {
                this.destroyStatement.run(sid);
                return callback(null, null);
            }

            callback(null, JSON.parse(row.sess));
        } catch (error) {
            callback(error);
        }
    }

    set(sid, sess, callback) {
        try {
            let expires = null;

            if (sess.cookie && sess.cookie.expires) {
                const timestamp = new Date(
                    sess.cookie.expires
                ).getTime();

                if (Number.isFinite(timestamp)) {
                    expires = timestamp;
                }
            }

            this.setStatement.run(
                sid,
                JSON.stringify(sess),
                expires
            );

            if (callback) callback(null);
        } catch (error) {
            if (callback) callback(error);
        }
    }

    destroy(sid, callback) {
        try {
            this.destroyStatement.run(sid);

            if (callback) callback(null);
        } catch (error) {
            if (callback) callback(error);
        }
    }

    touch(sid, sess, callback) {
        try {
            let expires = null;

            if (sess.cookie && sess.cookie.expires) {
                const timestamp = new Date(
                    sess.cookie.expires
                ).getTime();

                if (Number.isFinite(timestamp)) {
                    expires = timestamp;
                }
            }

            this.touchStatement.run(expires, sid);

            if (callback) callback(null);
        } catch (error) {
            if (callback) callback(error);
        }
    }
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL CHECK(priority IN ('high','medium','low')),
    deadline TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_user_deadline
  ON tasks(user_id, deadline);
`);


const sessionStore = new SQLiteSessionStore(db);

app.use(session({
    name: "studymate.sid",

    secret: process.env.SESSION_SECRET ||
        "studymate-local-development-secret-change-this",

    store: sessionStore,

    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));


// CSRF protection: issue a per-session token and require it on every state-changing API request.
app.get("/api/csrf", (req, res) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  res.json({ csrfToken: req.session.csrfToken });
});

app.use("/api", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const path = req.path;
  const method = req.method;

  const knownMutation =
    (method === "POST" && [
      "/register",
      "/login",
      "/chat",
      "/tasks",
      "/schedule",
      "/logout"
    ].includes(path)) ||

    (method === "PUT" && (
      /^\/plans\/\d{4}-\d{2}-\d{2}$/.test(path) ||
      path === "/settings" ||
      /^\/tasks\/\d+$/.test(path)
    )) ||

    (method === "PATCH" &&
      /^\/tasks\/\d+\/complete$/.test(path)) ||

    (method === "DELETE" &&
      /^\/tasks\/\d+$/.test(path));

  // مسیر نامعتبر را به میان‌افزار 404 بسپار
  if (!knownMutation) {
    return next();
  }

  const token = req.get("x-csrf-token");

  if (!token || !req.session.csrfToken ||
      token !== req.session.csrfToken) {
    return res.status(403).json({
      message: "درخواست معتبر نیست. صفحه را تازه‌سازی کنید."
    });
  }

  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "تعداد تلاش‌ها زیاد است. کمی بعد دوباره امتحان کنید." }
});

function cleanUser(row) {
  return { id: row.id, name: row.name, email: row.email };
}

function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ message: "ابتدا وارد حساب شوید." });
  next();
}


function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

  const parsed = new Date(date + "T00:00:00Z");

  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date;
}
// دریافت روزهای دارای برنامه در یک ماه
app.get("/api/plans/month/:year/:month", requireAuth, (req, res) => {
    const year = Number(req.params.year);
    const month = Number(req.params.month);

    if (
        !Number.isInteger(year) ||
        !Number.isInteger(month) ||
        year < 1900 ||
        year > 2200 ||
        month < 1 ||
        month > 12
    ) {
        return res.status(400).json({
            message: "ماه یا سال نامعتبر است."
        });
    }

    const startDate =
        `${year}-${String(month).padStart(2, "0")}-01`;

    const lastDay = new Date(year, month, 0).getDate();

    const endDate =
        `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const plans = db.prepare(`
        SELECT plan_date, schedule_data
        FROM study_plans
        WHERE user_id = ?
          AND plan_date >= ?
          AND plan_date <= ?
    `).all(req.session.userId, startDate, endDate);

    const dates = plans
    .filter(plan => {
        try {
            const sessions = JSON.parse(plan.schedule_data);

            return Array.isArray(sessions) &&
                sessions.some(session =>
                    session &&
                    typeof session === "object" &&
                    session.type === "study"
                );
        } catch {
            return false;
        }
    })
    .map(plan => plan.plan_date);
        

    res.json({ dates });
});

// =====================================
// دریافت برنامه‌های یک بازه برای تقویم
// =====================================

app.get("/api/plans/range", requireAuth, (req, res) => {

    const startDate = req.query.start;
    const endDate = req.query.end;

    if (
        !validDate(startDate) ||
        !validDate(endDate) ||
        startDate > endDate
    ) {
        return res.status(400).json({
            message: "بازه تاریخ معتبر نیست."
        });
    }

    const start = new Date(startDate + "T00:00:00Z");
    const end = new Date(endDate + "T00:00:00Z");

    const days = Math.floor(
        (end - start) / (1000 * 60 * 60 * 24)
    ) + 1;

    if (days > 62) {
        return res.status(400).json({
            message: "بازه انتخاب‌شده بیش از حد مجاز است."
        });
    }

    const rows = db.prepare(`
        SELECT plan_date, schedule_data
        FROM study_plans
        WHERE user_id = ?
          AND plan_date >= ?
          AND plan_date <= ?
        ORDER BY plan_date ASC
    `).all(
        req.session.userId,
        startDate,
        endDate
    );

    const plans = rows.map(row => {

        let schedule = [];

        try {
            schedule = JSON.parse(row.schedule_data);

            if (!Array.isArray(schedule)) {
                schedule = [];
            }

        } catch {
            schedule = [];
        }

        return {
            date: row.plan_date,
            schedule
        };

    });

    res.json({ plans });

});

// دریافت برنامه یک تاریخ
app.get("/api/plans/:date", requireAuth, (req, res) => {
    const date = req.params.date;

    if (!validDate(date)) {
        return res.status(400).json({
            message: "تاریخ نامعتبر است."
        });
    }

    const plan = db.prepare(`
        SELECT schedule_data
        FROM study_plans
        WHERE user_id = ? AND plan_date = ?
    `).get(req.session.userId, date);

    let schedule = [];

    if (plan) {
        try {
            const parsed = JSON.parse(plan.schedule_data);

            schedule = Array.isArray(parsed) ? parsed : [];
        } catch {
            schedule = [];
        }
    }

    res.json({ schedule });
});


// ذخیره برنامه یک تاریخ
app.put("/api/plans/:date", requireAuth, (req, res) => {

    const date = req.params.date;
    const schedule = req.body.schedule;

    if (
        !validDate(date) ||
        !Array.isArray(schedule) ||
        schedule.length > 500
    ) {
        return res.status(400).json({
            message: "اطلاعات برنامه معتبر نیست."
        });
    }

    const validSchedule = schedule.every(session => {

    if (
        !session ||
        typeof session !== "object" ||
        Array.isArray(session)
    ) {
        return false;
    }

    if (!["study", "break"].includes(session.type)) {
        return false;
    }

    if (
        typeof session.name !== "string" ||
        !session.name.trim() ||
        session.name.length > 100
    ) {
        return false;
    }

    if (
        !Number.isInteger(session.start) ||
        !Number.isInteger(session.end) ||
        !Number.isInteger(session.duration) ||
        session.start < 0 ||
        session.end <= session.start ||
        session.end > 1440 ||
        session.duration <= 0 ||
        session.duration > 1440
    ) {
        return false;
    }

    if (typeof session.completed !== "boolean") {
        return false;
    }

    if (
        session.elapsedSeconds !== undefined &&
        (
            !Number.isInteger(session.elapsedSeconds) ||
            session.elapsedSeconds < 0 ||
            session.elapsedSeconds > session.duration * 60
        )
    ) {
        return false;
    }

    if (
        session.skipped !== undefined &&
        typeof session.skipped !== "boolean"
    ) {
        return false;
    }

    return true;
});

if (!validSchedule) {
    return res.status(400).json({
        message: "ساختار جلسات برنامه معتبر نیست."
    });
}

    db.prepare(`
        INSERT INTO study_plans
            (user_id, plan_date, schedule_data)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id, plan_date)
        DO UPDATE SET
            schedule_data = excluded.schedule_data,
            updated_at = CURRENT_TIMESTAMP
    `).run(
        req.session.userId,
        date,
        JSON.stringify(schedule)
    );

    res.json({
        message: "برنامه ذخیره شد."
    });
});


const defaultSettings = {
  maxSession: 60,
  breakTime: 15,
  longBreakAfter: 3,
  longBreak: 30
};

// دریافت تنظیمات
app.get("/api/settings", requireAuth, (req, res) => {

    const result = db.prepare(`
        SELECT settings_data
        FROM user_settings
        WHERE user_id = ?
    `).get(req.session.userId);

    let settings = defaultSettings;

    if (result) {
        try {
            const parsed = JSON.parse(result.settings_data);

            if (
                parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
            ) {
                settings = {
                    ...defaultSettings,
                    ...parsed
                };
            }

        } catch {
            settings = defaultSettings;
        }
    }

    res.json({ settings });
});
// ذخیره تنظیمات
app.put("/api/settings", requireAuth, (req, res) => {
  const settings = req.body.settings;

  const valid =
    settings &&
    Number.isInteger(settings.maxSession) &&
    settings.maxSession >= 15 &&
    settings.maxSession <= 240 &&
    Number.isInteger(settings.breakTime) &&
    settings.breakTime >= 5 &&
    settings.breakTime <= 120 &&
    Number.isInteger(settings.longBreakAfter) &&
    settings.longBreakAfter >= 1 &&
    settings.longBreakAfter <= 20 &&
    Number.isInteger(settings.longBreak) &&
    settings.longBreak >= 5 &&
    settings.longBreak <= 120;

  if (!valid) {
    return res.status(400).json({
      message: "تنظیمات معتبر نیستند."
    });
  }

  db.prepare(`
    INSERT INTO user_settings (user_id, settings_data)
    VALUES (?, ?)
    ON CONFLICT(user_id)
    DO UPDATE SET
      settings_data = excluded.settings_data,
      updated_at = CURRENT_TIMESTAMP
  `).run(
    req.session.userId,
    JSON.stringify(settings)
  );

  res.json({ message: "تنظیمات ذخیره شدند." });
});


// دریافت تاریخچه ۱۰۰ پیام آخر
app.get("/api/chat", requireAuth, (req, res) => {
  const messages = db.prepare(`
    SELECT id, role, content, created_at
    FROM (
      SELECT id, role, content, created_at
      FROM chat_messages
      WHERE user_id = ?
      ORDER BY id DESC
      LIMIT 100
    )
    ORDER BY id ASC
  `).all(req.session.userId);

  res.json({ messages });
});

// ذخیره پیام
app.post("/api/chat", requireAuth, (req, res) => {
  const { role, content } = req.body;

  if (
    !["user", "assistant"].includes(role) ||
    typeof content !== "string" ||
    !content.trim() ||
    content.length > 4000
  ) {
    return res.status(400).json({
      message: "پیام معتبر نیست."
    });
  }

  const result = db.prepare(`
    INSERT INTO chat_messages (user_id, role, content)
    VALUES (?, ?, ?)
  `).run(
    req.session.userId,
    role,
    content.trim()
  );

  res.json({
    message: "پیام ذخیره شد.",
    id: Number(result.lastInsertRowid)
  });
});

// =====================================
// STUDYMATE - TO-DO TASK API
// =====================================

app.get("/api/tasks", requireAuth, (req, res) => {

    const tasks = db.prepare(`
        SELECT id, title, description, priority, deadline, completed
        FROM tasks
        WHERE user_id = ?
        ORDER BY deadline ASC, id DESC
    `).all(req.session.userId)
      .map(task => ({
          ...task,
          completed: Boolean(task.completed)
      }));

    res.json({ tasks });
});


function validateTaskInput(body) {

    const title = typeof body.title === "string"
        ? body.title.trim()
        : "";

    const description = typeof body.description === "string"
        ? body.description.trim()
        : "";

    const priority = body.priority;
    const deadline = body.deadline;

    if (
        !title ||
        title.length > 100 ||
        description.length > 500 ||
        !["high", "medium", "low"].includes(priority) ||
        !validDate(deadline)
    ) {
        return null;
    }

    return {
        title,
        description,
        priority,
        deadline
    };
}


// ثبت کار جدید
app.post("/api/tasks", requireAuth, (req, res) => {

    const task = validateTaskInput(req.body);

    if (!task) {
        return res.status(400).json({
            message: "عنوان، اولویت یا تاریخ تحویل معتبر نیست."
        });
    }

    const result = db.prepare(`
        INSERT INTO tasks (
            user_id,
            title,
            description,
            priority,
            deadline
        )
        VALUES (?, ?, ?, ?, ?)
    `).run(
        req.session.userId,
        task.title,
        task.description,
        task.priority,
        task.deadline
    );

    res.status(201).json({
        message: "کار ثبت شد.",
        id: Number(result.lastInsertRowid)
    });
});


// ویرایش کار
app.put("/api/tasks/:id", requireAuth, (req, res) => {

    const id = Number(req.params.id);
    const task = validateTaskInput(req.body);

    if (!Number.isSafeInteger(id) || id < 1 || !task) {
        return res.status(400).json({
            message: "اطلاعات کار معتبر نیست."
        });
    }

    const result = db.prepare(`
        UPDATE tasks
        SET
            title = ?,
            description = ?,
            priority = ?,
            deadline = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
    `).run(
        task.title,
        task.description,
        task.priority,
        task.deadline,
        id,
        req.session.userId
    );

    if (!result.changes) {
        return res.status(404).json({
            message: "کار پیدا نشد."
        });
    }

    res.json({ message: "کار به‌روزرسانی شد." });
});


// تغییر وضعیت انجام کار
app.patch("/api/tasks/:id/complete", requireAuth, (req, res) => {

    const id = Number(req.params.id);

    if (
        !Number.isSafeInteger(id) ||
        id < 1 ||
        typeof req.body.completed !== "boolean"
    ) {
        return res.status(400).json({
            message: "وضعیت کار معتبر نیست."
        });
    }

    const result = db.prepare(`
        UPDATE tasks
        SET completed = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND user_id = ?
    `).run(
        req.body.completed ? 1 : 0,
        id,
        req.session.userId
    );

    if (!result.changes) {
        return res.status(404).json({
            message: "کار پیدا نشد."
        });
    }

    res.json({ message: "وضعیت کار ذخیره شد." });
});


// حذف کار
app.delete("/api/tasks/:id", requireAuth, (req, res) => {

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            message: "شناسه کار معتبر نیست."
        });
    }

    const result = db.prepare(`
        DELETE FROM tasks
        WHERE id = ? AND user_id = ?
    `).run(id, req.session.userId);

    if (!result.changes) {
        return res.status(404).json({
            message: "کار پیدا نشد."
        });
    }

    res.json({ message: "کار حذف شد." });
});

app.post("/api/register", authLimiter, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ message: "نام باید بین ۲ تا ۶۰ کاراکتر باشد." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ message: "ایمیل معتبر وارد کنید." });
    }
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({ message: "رمز عبور باید حداقل ۸ و حداکثر ۷۲ کاراکتر باشد." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let result;
    try {
      result = db.prepare(
        "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)"
      ).run(name, email, passwordHash);
    } catch (err) {
      if (String(err.code).includes("SQLITE_CONSTRAINT")) {
        return res.status(409).json({ message: "این ایمیل قبلاً ثبت شده است." });
      }
      throw err;
    }

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ message: "ساخت نشست کاربری ناموفق بود." });
      req.session.userId = Number(result.lastInsertRowid);
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");
      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ message: "ذخیره نشست ناموفق بود." });
        const user = db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(req.session.userId);
        res.status(201).json({ message: "ثبت‌نام با موفقیت انجام شد.", user: cleanUser(user) });
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "خطای داخلی سرور." });
  }
});

app.post("/api/login", authLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

    // Keep the response generic so the endpoint does not reveal whether an email exists.
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "ایمیل یا رمز عبور اشتباه است." });
    }

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ message: "ورود ناموفق بود." });
      req.session.userId = user.id;
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");
      req.session.save((saveErr) => {
        if (saveErr) return res.status(500).json({ message: "ذخیره نشست ناموفق بود." });
        res.json({ message: "با موفقیت وارد شدید.", user: cleanUser(user) });
      });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "خطای داخلی سرور." });
  }
});

app.get("/api/me", requireAuth, (req, res) => {
  const user = db.prepare("SELECT id, name, email FROM users WHERE id = ?").get(req.session.userId);
  if (!user) return req.session.destroy(() => res.status(401).json({ message: "حساب کاربری پیدا نشد." }));
  res.json({ user: cleanUser(user) });
});

app.post("/api/schedule", requireAuth, (req, res) => {

  const schedule = req.body.schedule;

  if (!Array.isArray(schedule)) {
    return res.status(400).json({
      message: "اطلاعات برنامه معتبر نیست."
    });
  }

  const save = db.prepare(`
    INSERT INTO study_schedules
      (user_id, schedule_data)
    VALUES (?, ?)

    ON CONFLICT(user_id)
    DO UPDATE SET
      schedule_data = excluded.schedule_data,
      updated_at = CURRENT_TIMESTAMP
  `);

  save.run(
    req.session.userId,
    JSON.stringify(schedule)
  );

  res.json({
    message: "برنامه با موفقیت ذخیره شد."
  });

});
app.post("/api/logout", requireAuth, (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ message: "خروج ناموفق بود." });
    res.clearCookie("studymate.sid", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction
}); 
    res.json({ message: "از حساب خارج شدید." });
  });
});



// رتبه‌بندی ۱۰ کاربر برتر بر اساس درصد تکمیل جلسات و وظایف
app.get("/api/leaderboard", requireAuth, (req, res) => {
  try {
    const users = db.prepare(`
      SELECT
        u.id,
        u.name,
        COUNT(t.id) AS totalTasks,
        COALESCE(SUM(CASE WHEN t.completed = 1 THEN 1 ELSE 0 END), 0) AS completedTasks
      FROM users u
      LEFT JOIN tasks t ON t.user_id = u.id
      GROUP BY u.id, u.name
    `).all();

    const plans = db.prepare(`
      SELECT user_id, schedule_data
      FROM study_plans
    `).all();

    const stats = new Map(users.map(user => [user.id, {
      id: user.id,
      name: user.name,
      totalTasks: Number(user.totalTasks) || 0,
      completedTasks: Number(user.completedTasks) || 0,
      totalStudySessions: 0,
      completedStudySessions: 0,
      studySeconds: 0
    }]));

    for (const plan of plans) {
      const userStats = stats.get(plan.user_id);
      if (!userStats) continue;

      let sessions;
      try {
        sessions = JSON.parse(plan.schedule_data);
      } catch {
        continue;
      }

      if (!Array.isArray(sessions)) continue;

      for (const session of sessions) {
        if (!session || session.type !== "study") continue;

        userStats.totalStudySessions += 1;

        if (session.completed === true && session.skipped !== true) {
          userStats.completedStudySessions += 1;
        }

        const elapsed = Number(session.elapsedSeconds);
        if (Number.isFinite(elapsed) && elapsed > 0) {
          userStats.studySeconds += elapsed;
        }
      }
    }

    const rankedUsers = [...stats.values()]
      .map(user => {
        const totalItems = user.totalTasks + user.totalStudySessions;
        const completedItems = user.completedTasks + user.completedStudySessions;

        return {
          name: user.name,
          progressPercent: totalItems > 0
            ? Math.round((completedItems / totalItems) * 100)
            : 0,
          completedTasks: user.completedTasks,
          studyHours: Math.round((user.studySeconds / 3600) * 10) / 10,
          activityCount: totalItems
        };
      })
      .filter(user => user.activityCount > 0)
      .sort((a, b) =>
        b.progressPercent - a.progressPercent ||
        b.studyHours - a.studyHours ||
        b.completedTasks - a.completedTasks
      )
      .slice(0, 10)
      .map(({ activityCount, ...user }) => user);

    res.json({ users: rankedUsers });
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({ message: "دریافت رتبه‌بندی کاربران ناموفق بود." });
  }
});
// مدیریت مسیرهای نامعتبر API
app.use("/api", (_req, res) => {
    res.status(404).json({
        message: "مسیر API پیدا نشد."
    });
});
// مسیر فایل‌های ساخته‌شده توسط Vite
const distPath = path.resolve(__dirname, "../dist");

// فایل‌های اصلی StudyMate
app.use(express.static(distPath));
// برخی اسکریپت‌های کلاسیک (مانند src/main.js) توسط Vite باندل نمی‌شوند و مستقیماً از /src بارگذاری می‌شوند
app.use("/src", express.static(path.resolve(__dirname, "../src")));

// فایل‌های ورود و ثبت‌نام
app.use(
    "/loginregister/public",
    express.static(path.join(__dirname, "public"))
);

// نمایش صفحه اصلی در مسیرهای ناشناخته غیر API
app.get("*", (req, res, next) => {
    res.sendFile(
        path.join(distPath, "index.html"),
        (err) => {
            if (err) next(err);
        }
    );
});

db.exec(`
  CREATE TABLE IF NOT EXISTS study_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE,
    schedule_data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS study_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    plan_date TEXT NOT NULL,
    schedule_data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE,
    UNIQUE(user_id, plan_date)
  );

  CREATE TABLE IF NOT EXISTS user_settings (
    user_id INTEGER PRIMARY KEY,
    settings_data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_chat_user
  ON chat_messages(user_id, id);
`);
app.use((err, req, res, next) => {
    console.error("Server Error:", err);

    if (res.headersSent) {
        return next(err);
    }

    const status = err.status || 500;

    res.status(status).json({
        message: status === 500
            ? "خطای داخلی سرور رخ داده است."
            : err.message
    });
});
app.listen(PORT, "0.0.0.0", () => {
    console.log(`StudyMate server is running on port ${PORT}`);
});