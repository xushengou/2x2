// Sync the pet stat to the database 

let __petLoadedOnce = false;
let __petSaveTimer = null;

function __clamp(v, fallback = 50) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function __getStats() {
  try {
    if (typeof stats !== "undefined" && stats) return stats;
  } catch (_) {}
  return null;
}

async function loadPetFromServer() {
  try {
    const r = await fetch("/api/pet", { credentials: "include" });
    if (!r.ok) return;

    const pet = await r.json();
    const s = __getStats();
    if (!s) {
      console.warn("[pet_sync] stats not found; is script.js loaded before pet_sync_v2.js?");
      return;
    }

    s.hunger    = __clamp(pet.hunger, 50);
    s.hydration = __clamp(pet.thirst, 50);
    s.health    = __clamp(pet.health, 50);
    s.happiness = __clamp(pet.happiness, 50);

    __petLoadedOnce = true;

    if (typeof updateUI === "function") updateUI();
  } catch (e) {
    console.warn("Failed to load pet:", e);
  }
}

function savePetToServerDebounced() {
  if (!__petLoadedOnce) return;

  if (__petSaveTimer) clearTimeout(__petSaveTimer);
  __petSaveTimer = setTimeout(async () => {
    try {
      const s = __getStats();
      if (!s) return;

      const payload = {
        hunger: s.hunger,
        thirst: s.hydration,
        health: s.health,
        happiness: s.happiness
      };

      const res = await fetch("/api/pet", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const txt = await res.text().catch(() => "");
        console.warn("[pet_sync] PUT /api/pet failed:", res.status, txt);
      }
    } catch (e) {
      console.warn("Failed to save pet:", e);
    }
  }, 500);
}

// Wrap updateUI
function patchUpdateUIForPetSave() {
  if (typeof updateUI !== "function") return;

  const original = updateUI;
  if (original.__petWrappedV2) return;

  function wrappedUpdateUI() {
    const ret = original.apply(this, arguments);
    savePetToServerDebounced();
    return ret;
  }
  wrappedUpdateUI.__petWrappedV2 = true;

  updateUI = wrappedUpdateUI;
}

window.addEventListener("DOMContentLoaded", () => {
  patchUpdateUIForPetSave();
  loadPetFromServer();
});
