(function () {
  // Use the existing global deck/currentIndex if script.js defines them
  // Fallback so this file doesn't crash if loaded early.
  if (typeof window.deck === "undefined") window.deck = [];
  if (typeof window.currentIndex === "undefined") window.currentIndex = 0;

  const DECK_PREVIEW_ID = "deck-preview";
  const FILE_INPUT_ID = "file-input";      
  const IMPORT_BTN_ID  = "import-txt-btn"; 

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }

  function setDeckPreviewEmpty() {
    const box = $(DECK_PREVIEW_ID);
    if (!box) return;
    box.innerHTML = `
      <div style="text-align:center;color:var(--text-secondary);font-size:12px;padding:10px;">
        No cards yet.
      </div>
    `;
  }

  function renderDeckPreview() {
    const box = $(DECK_PREVIEW_ID);
    if (!box) return;

    if (!Array.isArray(window.deck) || window.deck.length === 0) {
      setDeckPreviewEmpty();
      return;
    }

    box.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.style.display = "flex";
    wrap.style.flexWrap = "wrap";
    wrap.style.gap = "8px";

    window.deck.forEach((card, i) => {
      const chip = document.createElement("div");
      chip.className = "deck-chip";
      chip.textContent = String(card.number ?? (i + 1));

      chip.style.minWidth = "34px";
      chip.style.height = "34px";
      chip.style.display = "flex";
      chip.style.alignItems = "center";
      chip.style.justifyContent = "center";
      chip.style.borderRadius = "10px";
      chip.style.fontWeight = "bold";
      chip.style.fontSize = "12px";
      chip.style.cursor = "pointer";
      chip.style.background = "rgba(162, 155, 254, 0.18)";
      chip.style.border = "2px solid rgba(162, 155, 254, 0.35)";
      chip.style.color = "var(--text)";

      // Click chip to jump to that card in study mode
      chip.onclick = () => {
        window.currentIndex = i;
        if (typeof window.updateCardView === "function") {
          try { window.updateCardView(); } catch (_) {}
        }
      };

      wrap.appendChild(chip);
    });

    box.appendChild(wrap);
  }

  async function apiJSON(url, opts) {
    const r = await fetch(url, Object.assign({
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    }, opts || {}));

    let data = null;
    try { data = await r.json(); } catch (_) {}
    if (!r.ok) {
      const msg = (data && (data.error || data.code || data.detail)) || `Request failed (${r.status})`;
      throw new Error(msg);
    }
    return data;
  }

  // ---------- load / save ----------
  async function loadFlashcards() {
    try {
      const list = await apiJSON("/api/flashcards", { method: "GET" });
      // expected: [{id, number, front, back}, ...]
      window.deck = Array.isArray(list) ? list.sort((a,b)=> (a.number||0)-(b.number||0)) : [];
      window.currentIndex = 0;
      renderDeckPreview();
    } catch (e) {
      console.warn("Failed to load flashcards:", e);
      // don't wipe local deck if API fails; but ensure preview isn't stuck
      renderDeckPreview();
    }
  }

  async function addFlashcard(front, back) {
    const payload = { front: String(front || "").trim(), back: String(back || "").trim() };
    if (!payload.front || !payload.back) return;

    await apiJSON("/api/flashcards", { method: "POST", body: JSON.stringify(payload) });
    await loadFlashcards(); // refresh so saved-card boxes show
  }

  // ---------- import .txt ----------
  function parseTxtToPairs(text) {
    // Accept formats per line:
    // 1) front|back
    // 2) front\tback
    // 3) front :: back
    // 4) front - back (only if exactly one " - " exists)
    const lines = String(text || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const out = [];

    for (const line of lines) {
      let front = "", back = "";

      if (line.includes("|")) {
        const parts = line.split("|");
        front = parts.shift().trim();
        back = parts.join("|").trim();
      } else if (line.includes("\t")) {
        const parts = line.split("\t");
        front = parts.shift().trim();
        back = parts.join("\t").trim();
      } else if (line.includes("::")) {
        const parts = line.split("::");
        front = parts.shift().trim();
        back = parts.join("::").trim();
      } else if (line.includes(" - ")) {
        const parts = line.split(" - ");
        if (parts.length === 2) {
          front = parts[0].trim();
          back = parts[1].trim();
        }
      }

      if (front && back) out.push([front, back]);
    }
    return out;
  }

  async function handleTxtFile(file) {
    const text = await file.text();
    const pairs = parseTxtToPairs(text);

    if (pairs.length === 0) {
      alert("Couldn't find any cards in that file.\nUse lines like: Front|Back");
      return;
    }

    // add sequentially (simple + reliable)
    for (const [f, b] of pairs) {
      await addFlashcard(f, b);
    }
    alert(`Imported ${pairs.length} cards ✅`);
  }

  // ---------- patch existing functions ----------
  // Replace addCard() from script.js so it writes to Firebase + updates Saved Cards
  window.addCard = async function () {
    const fEl = $("input-front");
    const bEl = $("input-back");
    const f = fEl ? fEl.value : "";
    const b = bEl ? bEl.value : "";

    if (!f.trim() || !b.trim()) {
      alert("Please fill in both front and back.");
      return;
    }

    try {
      await addFlashcard(f, b);
      if (fEl) fEl.value = "";
      if (bEl) bEl.value = "";
    } catch (e) {
      alert(`Add card failed: ${e.message}`);
    }
  };

  // Replace handleFileUpload() so import works even if old HTML calls it
  window.handleFileUpload = async function (input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    if (!/\.txt$/i.test(file.name)) {
      alert("Please choose a .txt file");
      input.value = "";
      return;
    }
    try {
      await handleTxtFile(file);
    } catch (e) {
      alert(`Import failed: ${e.message}`);
    } finally {
      input.value = "";
    }
  };

  // Hook up the "Import TXT" button to open the file picker
  function wireImportButton() {
    const btn = $(IMPORT_BTN_ID);
    const fileInput = $(FILE_INPUT_ID);
    if (!btn || !fileInput) return;

    btn.addEventListener("click", () => fileInput.click());
  }

  // Ensure preview is visible even before login load (it will refresh after /api)
  function init() {
    renderDeckPreview();
    wireImportButton();
    loadFlashcards();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
