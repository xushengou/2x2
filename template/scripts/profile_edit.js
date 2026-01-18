let __editingProfile = false;

function __qs(id) { return document.getElementById(id); }

function setProfileError(msg) {
  const box = __qs("profile-error");
  if (!box) return;
  if (!msg) {
    box.style.display = "none";
    box.innerText = "";
    return;
  }
  box.innerText = msg;
  box.style.display = "block";
}

function friendlyProfileMessage(server) {
  const code = (server?.code || "").toString();
  const err  = (server?.error || "").toString();
  const det  = (server?.detail || "").toString();
  const raw  = (code + " " + err + " " + det).toUpperCase();

  if (raw.includes("WEAK_PASSWORD") || raw.includes("AT LEAST 6") || raw.includes("6 CHAR")) {
    return "Password must be at least 6 characters.";
  }
  if (raw.includes("INVALID_PASSWORD")) {
    return "Invalid password. Try a different one.";
  }
  if (raw.includes("INVALID_EMAIL")) {
    return "Please enter a valid email address.";
  }
  if (raw.includes("ALREADY IN USE") || raw.includes("EMAIL_EXISTS")) {
    return "That email is already in use.";
  }

  return server?.error || "Profile update failed.";
}

function setProfileEditable(on) {
  const user = __qs("profile-user");
  const email = __qs("profile-email");
  const pwMasked = __qs("profile-password");
  const pwWrap = __qs("new-password-wrap");
  const btn = __qs("edit-save-btn");

  if (user) user.disabled = !on;
  if (email) email.disabled = !on;
  if (pwMasked) pwMasked.disabled = true;

  if (pwWrap) pwWrap.style.display = on ? "block" : "none";

  const pwNew = __qs("profile-pass-new");
  const pwNew2 = __qs("profile-pass-new2");
  if (!on) {
    if (pwNew) pwNew.value = "";
    if (pwNew2) pwNew2.value = "";
  }

  if (btn) btn.innerHTML = on ? "💾 Save" : "✏️ Edit";
}

async function loadProfileIntoPopup() {
  try {
    const r = await fetch("/api/me", { credentials: "include" });
    if (!r.ok) return;

    const data = await r.json();
    const user = __qs("profile-user");
    const email = __qs("profile-email");
    const pw = __qs("profile-password");

    if (user) user.value = data.username || "Student";
    if (email) email.value = data.email || "";

    const len = (typeof data.password_length === "number" && data.password_length > 0) ? data.password_length : 8;
    if (pw) pw.value = "*".repeat(len);

    setProfileError("");
    __editingProfile = false;
    setProfileEditable(false);
  } catch (e) {
    console.warn("Failed to load profile:", e);
  }
}

async function saveProfileToServer() {
  setProfileError("");

  const username = __qs("profile-user")?.value.trim();
  const newEmail = __qs("profile-email")?.value.trim();

  const pwNew = __qs("profile-pass-new")?.value || "";
  const pwNew2 = __qs("profile-pass-new2")?.value || "";

  if (!username || !newEmail) {
    setProfileError("Username and email are required.");
    return false;
  }

  if ((pwNew || pwNew2) && pwNew !== pwNew2) {
    setProfileError("Passwords do not match.");
    return false;
  }

  const payload = { username, email: newEmail };
  if (pwNew) payload.password = pwNew;

  try {
    const r = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload)
    });

    let data = {};
    try { data = await r.json(); } catch (_) {}

    if (!r.ok) {
      setProfileError(friendlyProfileMessage(data));
      return false;
    }

    return true;
  } catch (e) {
    console.warn("Profile update failed:", e);
    setProfileError("Profile update failed.");
    return false;
  }
}

async function toggleEditSaveProfile() {
  if (!__editingProfile) {
    __editingProfile = true;
    setProfileError("");
    setProfileEditable(true);
    return;
  }

  const ok = await saveProfileToServer();
  if (!ok) return;

  __editingProfile = false;
  setProfileEditable(false);
  await loadProfileIntoPopup();
}

window.addEventListener("DOMContentLoaded", () => {
  loadProfileIntoPopup();
});
