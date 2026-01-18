
// AI Daily Quest 2x a day and gives +10 coins once completed
function __dqListEl() { return document.getElementById("ai-quest-list"); }
function __dqStartView() { return document.getElementById("ai-start-view"); }
function __dqLoadingView() { return document.getElementById("ai-loading-view"); }

function __dqShowLoading(show) {
  const lv = __dqLoadingView();
  if (!lv) return;
  lv.classList.toggle("hidden", !show);
}

function __dqEnsureContainer() {
  let list = __dqListEl();
  if (list) return list;

  const startView = __dqStartView();
  if (!startView) return null;

  list = document.createElement("div");
  list.id = "ai-quest-list";

  const btn = startView.querySelector("button");
  if (btn) startView.insertBefore(list, btn);
  else startView.appendChild(list);

  return list;
}

function __dqRender(quests) {
  const list = __dqEnsureContainer();
  if (!list) return;

  list.innerHTML = "";
  const wrap = document.createElement("div");
  wrap.className = "dq-wrap";

  (quests || []).forEach((q) => {
    const row = document.createElement("div");
    row.className = "dq-item";
    if (q.done) row.classList.add("dq-done");

    const text = document.createElement("div");
    text.className = "dq-text";
    text.textContent = q.text || "";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.className = "dq-check";
    cb.checked = !!q.done;

    cb.addEventListener("click", (e) => e.stopPropagation());
    cb.addEventListener("change", async () => {
      if (!cb.checked) {
        cb.checked = true; // no un-complete
        return;
      }
      await completeDailyQuest(q.qid);
    });

    row.appendChild(text);
    row.appendChild(cb);
    wrap.appendChild(row);
  });

  list.appendChild(wrap);
}

async function generateAIQuest() {
  __dqShowLoading(true);
  try {
    const r = await fetch("/api/daily_quests", { credentials: "include" });
    if (!r.ok) throw new Error("fetch failed");
    const data = await r.json();
    __dqRender(data.quests || []);
  } catch (e) {
    console.warn("daily quests load failed:", e);
    alert("Failed to load daily quests.");
  } finally {
    __dqShowLoading(false);
  }
}

async function completeDailyQuest(qid) {
  try {
    const r = await fetch("/api/daily_quests/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ qid })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      alert(data.error || "Failed to complete quest.");
      return await generateAIQuest();
    }

    if (typeof data.coins === "number") {
      window.coins = data.coins;
      if (typeof updateUI === "function") updateUI();
    }

    await generateAIQuest();
  } catch (e) {
    console.warn("complete quest failed:", e);
    alert("Network error completing quest.");
    await generateAIQuest();
  }
}
