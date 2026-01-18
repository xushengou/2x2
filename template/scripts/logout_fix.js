async function logout() {
  try {
    await fetch("/api/logout", { method: "POST", credentials: "include" });
  } catch (e) {
    // incase of a fail request, it redirects the user away from the dashboard
    console.warn("Logout request failed:", e);
  }
  window.location.href = "login.html";
}
