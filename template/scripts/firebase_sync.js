let __coinsSaveTimer = null;
let __coinsLoadedOnce = false;

// Debounced save to Firestore via Flask
function saveCoinsToServerDebounced() {
  if (!__coinsLoadedOnce) return; // don't overwrite before initial load

  if (__coinsSaveTimer) clearTimeout(__coinsSaveTimer);
  __coinsSaveTimer = setTimeout(async () => {
    try {
      await fetch("/api/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ coins: coins })
      });
    } catch (e) {
      console.warn("Failed to save coins:", e);
    }
  }, 400);
}

async function loadCoinsFromServer() {
  try {
    const r = await fetch("/api/me", { credentials: "include" });
    if (!r.ok) {
      // Not logged in -> bounce to login
      window.location.href = "login.html";
      return;
    }
    const data = await r.json();

    // Pull coins from Firestore (default 0 if missing)
    const serverCoins = (data && typeof data.coins === "number") ? data.coins : 0;
    coins = serverCoins;

    __coinsLoadedOnce = true;

    // Update UI using your existing renderer
    if (typeof updateUI === "function") updateUI();
  } catch (e) {
    console.warn("Failed to load coins:", e);
  }
}

// Patch coin-changing functions without touching the original file
function patchCoinMutators() {
  // buy() subtracts coins
  if (typeof buy === "function") {
    const _buy = buy;
    window.buy = function (...args) {
      const before = coins;
      const ret = _buy(...args);  // keeps price (3rd arg) + anything else
      if (coins !== before) saveCoinsToServerDebounced();
      return ret;
    };
  }

  // addTask() rewards coins when completing a task (in your current script)
  if (typeof addTask === "function") {
    const _addTask = addTask;
    window.addTask = function() {
      const before = coins;
      const ret = _addTask();
      // Completion happens later on click; wrap click handler by event delegation isn't clean.
      // Instead, we also patch updateUI which is called right after coins changes in your code.
      if (coins !== before) saveCoinsToServerDebounced();
      return ret;
    };
  }

  // toggleTimer() rewards coins when session completes
  if (typeof toggleTimer === "function") {
    const _toggleTimer = toggleTimer;
    window.toggleTimer = function() {
      const before = coins;
      const ret = _toggleTimer();
      if (coins !== before) saveCoinsToServerDebounced();
      return ret;
    };
  }

  // startFocusMode() rewards coins at completion
  if (typeof startFocusMode === "function") {
    const _startFocusMode = startFocusMode;
    window.startFocusMode = function() {
      const before = coins;
      const ret = _startFocusMode();
      if (coins !== before) saveCoinsToServerDebounced();
      return ret;
    };
  }

  // Universal fallback: whenever updateUI runs after coins changes, save.
  if (typeof updateUI === "function") {
    const _updateUI = updateUI;
    window.updateUI = function() {
      const ret = _updateUI();
      saveCoinsToServerDebounced();
      return ret;
    };
  }
}

// Init after page + original script has loaded
window.addEventListener("DOMContentLoaded", () => {
  patchCoinMutators();
  loadCoinsFromServer();
});
