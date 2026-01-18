// Sync todo to the firebase 
function __todoContainer() {
  return document.getElementById("task-list");
}

function __todoInput() {
  return document.getElementById("new-task");
}

function __int(n, fallback = 0) {
  const x = parseInt(n, 10);
  return Number.isFinite(x) ? x : fallback;
}

function __sortTodos(list) {
  return (list || []).slice().sort((a, b) => {
    const ad = !!a.done;
    const bd = !!b.done;
    if (ad !== bd) return ad ? 1 : -1; // done at bottom
    return __int(a.number, 0) - __int(b.number, 0);
  });
}

function __applyDone(li, done) {
  li.classList.toggle("todo-done", !!done);
  li.dataset.done = String(!!done);
  const cb = li.querySelector(".todo-check");
  if (cb) cb.checked = !!done;
}

function __renderRow(t) {
  const li = document.createElement("li");
  li.className = "todo-item";
  li.dataset.todoId = t.id;
  li.dataset.number = String(t.number ?? 0);
  li.dataset.coinWorth = String(t.coin_worth ?? 10);
  li.dataset.done = String(!!t.done);

  const text = document.createElement("span");
  text.className = "todo-text";
  text.textContent = t.todo_name ?? "";

  const cb = document.createElement("input");
  cb.type = "checkbox";
  cb.className = "todo-check";

  li.appendChild(text);
  li.appendChild(cb);

  __applyDone(li, !!t.done);

  // prevent any parent click handlers from interfering
  cb.addEventListener("click", (e) => e.stopPropagation());

  cb.addEventListener("change", async () => {
    const id = li.dataset.todoId;
    if (!id) return;

    const newDone = cb.checked;

    // optimistic
    __applyDone(li, newDone);

    // coins award only when marking done
    if (newDone) {
      const gain = __int(li.dataset.coinWorth, 10);
      try { coins += gain; } catch (_) {}
      try { if (typeof updateUI === "function") updateUI(); } catch (_) {}
      try { if (typeof playSound === "function") playSound("coin"); } catch (_) {}
    }

    try {
      const r = await fetch(`/api/todos/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ done: newDone })
      });

      if (!r.ok) {
        // revert
        cb.checked = !newDone;
        __applyDone(li, !newDone);
        alert("Failed to update task.");
      }
    } catch (e) {
      cb.checked = !newDone;
      __applyDone(li, !newDone);
      alert("Network error updating task.");
    }

    __reorderDom();
  });

  return li;
}

function __reorderDom() {
  const c = __todoContainer();
  if (!c) return;
  const items = Array.from(c.querySelectorAll(".todo-item"));
  items.sort((a, b) => {
    const ad = a.dataset.done === "true";
    const bd = b.dataset.done === "true";
    if (ad !== bd) return ad ? 1 : -1;
    return __int(a.dataset.number, 0) - __int(b.dataset.number, 0);
  });
  c.innerHTML = "";
  items.forEach((x) => c.appendChild(x));
}

function __renderList(list) {
  const c = __todoContainer();
  if (!c) return;
  c.innerHTML = "";
  __sortTodos(list).forEach((t) => c.appendChild(__renderRow(t)));
  try { if (typeof refreshSection === "function") refreshSection("todo"); } catch (_) {}
}

async function refreshTodos() {
  try {
    const r = await fetch("/api/todos", { credentials: "include" });
    if (!r.ok) throw new Error("fetch failed");
    const list = await r.json();
    __renderList(list);
  } catch (e) {
    console.warn("refreshTodos failed:", e);
    alert("Failed to refresh tasks.");
  }
}

// Override your existing addTask() button handler
async function addTask() {
  const input = __todoInput();
  const name = input ? input.value.trim() : "";
  if (!name) return;

  const coin_worth = 10;

  try {
    const r = await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ todo_name: name, coin_worth })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      alert(data.error || "Failed to add task.");
      return;
    }

    // append instantly
    const c = __todoContainer();
    if (c) {
      c.appendChild(__renderRow({
        id: data.id,
        number: data.number,
        todo_name: name,
        coin_worth,
        done: false
      }));
      __reorderDom();
    }

    if (input) input.value = "";
    try { if (typeof playSound === "function") playSound("click"); } catch (_) {}

  } catch (e) {
    console.warn("addTask failed:", e);
    alert("Failed to add task.");
  }
}

// "Refresh" red button should CLEAR completed items
async function clearCompleted() {
  const c = __todoContainer();
  if (!c) return;

  const doneRows = Array.from(c.querySelectorAll(".todo-item.todo-done"));
  if (doneRows.length === 0) return;

  for (const li of doneRows) {
    const id = li.dataset.todoId;
    if (!id) continue;
    try {
      const r = await fetch(`/api/todos/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (r.ok) li.remove();
    } catch (_) {}
  }

  __reorderDom();
}

// Expose refreshTodos to your button if you ever want it
window.refreshTodos = refreshTodos;

// Auto-load on page load (after login, backend session exists)
document.addEventListener("DOMContentLoaded", () => {
  // Only try loading when task list exists on this page
  if (__todoContainer()) refreshTodos();
});
