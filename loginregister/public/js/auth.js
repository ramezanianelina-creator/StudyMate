async function getCsrfToken() {
  const response = await fetch("/api/csrf", { credentials: "same-origin" });
  if (!response.ok) throw new Error("ارتباط با سرور برقرار نشد.");
  const data = await response.json();
  return data.csrfToken;
}

async function apiPost(url, body) {
  const token = await getCsrfToken();
  const response = await fetch(url, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "درخواست انجام نشد.");
  return data;
}

function showMessage(element, message, success = false) {
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("success", success);
}

document.querySelectorAll("[data-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.toggle);
    if (!input) return;
    const visible = input.type === "text";
    input.type = visible ? "password" : "text";
    button.textContent = visible ? "نمایش" : "مخفی";
  });
});

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.getElementById("formMessage");
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    showMessage(message, "در حال بررسی اطلاعات...");
    try {
      const form = new FormData(loginForm);
      await apiPost("/api/login", {
        email: form.get("email"),
        password: form.get("password")
      });
     window.location.href = "/";
    } catch (error) {
      showMessage(message, error.message);
    } finally {
      button.disabled = false;
    }
  });
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.getElementById("formMessage");
    const button = registerForm.querySelector('button[type="submit"]');
    const form = new FormData(registerForm);
    const password = form.get("password");
    if (password !== form.get("confirmPassword")) {
      showMessage(message, "رمز عبور و تکرار آن یکسان نیستند.");
      return;
    }
    button.disabled = true;
    showMessage(message, "در حال ساخت حساب...");
    try {
      await apiPost("/api/register", {
        name: form.get("name"),
        email: form.get("email"),
        password
      });
      window.location.href = "/";
    } catch (error) {
      showMessage(message, error.message);
    } finally {
      button.disabled = false;
    }
  });
}

const dashboard = document.getElementById("userName");
if (dashboard) {
  fetch("/api/me", { credentials: "same-origin" })
    .then(async (response) => {
      if (!response.ok) throw new Error("ابتدا وارد حساب شوید.");
      return response.json();
    })
    .then(({ user }) => {
      document.getElementById("userName").textContent = user.name;
      document.getElementById("userEmail").textContent = user.email;
    })
    .catch(() => { window.location.href = "/"; });
}

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
      await apiPost("/api/logout", {});
      window.location.href = "/";
    } catch (error) {
      showMessage(document.getElementById("dashboardMessage"), error.message);
      logoutBtn.disabled = false;
    }
  });
}

const forgotLink = document.getElementById("forgotLink");
if (forgotLink) {
  forgotLink.addEventListener("click", (event) => {
    event.preventDefault();
    showMessage(document.getElementById("formMessage"), "برای بازیابی رمز عبور باید سرویس ارسال ایمیل و فرایند تأیید هویت اضافه شود.");
  });
}
/* INTERACTIVE GLASS BACKGROUND */

(function () {

    const root = document.documentElement;

    const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduceMotion) return;

    let animationFrame = null;

    document.addEventListener("pointermove", function (event) {

        if (animationFrame) {
            cancelAnimationFrame(animationFrame);
        }

        animationFrame = requestAnimationFrame(function () {

            const x = (event.clientX / window.innerWidth) * 100;
            const y = (event.clientY / window.innerHeight) * 100;

            root.style.setProperty("--pointer-x", `${x}%`);
            root.style.setProperty("--pointer-y", `${y}%`);

        });

    });

})();