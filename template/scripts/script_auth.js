function goTo(page) {
  window.location.href = page;
}

function setAuthError(msg) {
  const box = document.getElementById("auth-error");
  if (!box) {
    if (msg) alert(msg);
    return;
  }
  if (!msg) {
    box.style.display = "none";
    box.innerText = "";
    return;
  }
  box.innerText = msg;
  box.style.display = "block";
}

function friendlyAuthMessage(server) {
  const code = (server?.code || "").toString();
  const err  = (server?.error || "").toString();
  const det  = (server?.detail || "").toString();
  const raw  = (code + " " + err + " " + det).toUpperCase();

  if (raw.includes("WEAK_PASSWORD") || raw.includes("AT LEAST 6") || raw.includes("6 CHAR")) {
    return "Password must be at least 6 characters.";
  }
  if (raw.includes("INVALID_PASSWORD")) return "Incorrect password.";
  if (raw.includes("EMAIL_NOT_FOUND")) return "No account found with that email.";
  if (raw.includes("INVALID_EMAIL")) return "Please enter a valid email address.";
  if (raw.includes("EMAIL_EXISTS") || raw.includes("ALREADY IN USE")) return "That email is already in use.";

  return server?.error || "Request failed.";
}

async function login() {
  setAuthError("");

  const email = document.getElementById("email-input")?.value.trim();
  const password = document.getElementById("pass-input")?.value.trim();

  if (!email || !password) {
    setAuthError("Email and password required.");
    return;
  }

  const r = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password })
  });

  let data = {};
  try { data = await r.json(); } catch (_) {}

  if (!r.ok) {
    setAuthError(friendlyAuthMessage(data));
    return;
  }

  window.location.href = "dashboard.html";
}

async function signup() {
  setAuthError("");

  const username = document.getElementById("user-input")?.value.trim();
  const email = document.getElementById("email-input")?.value.trim();
  const password = document.getElementById("pass-input")?.value.trim();

  if (!username || !email || !password) {
    setAuthError("All fields required.");
    return;
  }

  const r = await fetch("/api/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ username, email, password })
  });

  let data = {};
  try { data = await r.json(); } catch (_) {}

  if (!r.ok) {
    setAuthError(friendlyAuthMessage(data));
    return;
  }

  window.location.href = "dashboard.html";
}

async function logout() {
  await fetch("/api/logout", { method: "POST", credentials: "include" });
  window.location.href = "login.html";
}

// Optional: page protection helper
async function protectDashboard() {
  const r = await fetch("/api/me", { credentials: "include" });
  if (!r.ok) window.location.href = "login.html";
}
