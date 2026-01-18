// Pet Chat AI (v3)
// - Overrides placeholder sendMessage() from script.js
// - Shows backend error detail on screen to help debugging
// - Matches your dashboard.html IDs: #chat-input and #chat-history

(() => {
  const input = document.getElementById("chat-input");
  const history = document.getElementById("chat-history");
  if (!input || !history) return;

  function addBubble(text, who) {
    const div = document.createElement("div");
    div.className = `chat-bubble ${who === "user" ? "chat-user" : "chat-pet"}`;
    div.textContent = text;
    history.appendChild(div);
    history.scrollTop = history.scrollHeight;
  }

  async function aiSendMessage() {
    const msg = (input.value || "").trim();
    if (!msg) return;

    addBubble(msg, "user");
    input.value = "";

    const typing = document.createElement("div");
    typing.className = "chat-bubble chat-pet";
    typing.textContent = "Kat is thinking...";
    history.appendChild(typing);
    history.scrollTop = history.scrollHeight;

    try {
      const res = await fetch("/api/petchat", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });

      const data = await res.json().catch(() => ({}));
      typing.remove();

      if (!res.ok) {
        const detail = data.detail ? ` (${data.detail})` : "";
        addBubble((data.error || `Chat failed (${res.status})`) + detail, "pet");
        return;
      }

      addBubble(data.reply || "(no reply)", "pet");
    } catch (e) {
      typing.remove();
      addBubble("Network error. Make sure Flask is running and you opened the site via http://127.0.0.1:5001 (not Live Server).", "pet");
    }
  }

  window.sendMessage = aiSendMessage;

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      aiSendMessage();
    }
  });
})();
