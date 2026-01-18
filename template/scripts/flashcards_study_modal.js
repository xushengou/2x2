// ==========================================
// Flashcards Study Modal (v2 FIX)
// Fix: if deck hasn't loaded yet when user clicks Start Studying,
// we fetch /api/flashcards on-demand so it never falsely says "Add cards first".
// ==========================================

(function () {
  const START_BTN_ID = "start-study-btn";
  const MODAL_ID = "study-modal-overlay";

  function ensureModalStyles() {
    if (document.getElementById("study-modal-styles")) return;
    const style = document.createElement("style");
    style.id = "study-modal-styles";
    style.textContent = `
      #${MODAL_ID}{
        position: fixed;
        inset: 0;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 22px;
        z-index: 9999;
        background: rgba(0,0,0,0.25);
        backdrop-filter: blur(2px);
      }
      #${MODAL_ID}.open{ display: flex; }

      .study-modal{
        width: min(760px, 92vw);
        border-radius: 26px;
        padding: 18px 18px 16px;
        position: relative;
        box-shadow: 0 18px 55px rgba(0,0,0,0.25);
        border: 3px solid rgba(108, 92, 231, 0.25);
        background: var(--bg, #f6f7fb);
      }

      .study-modal-header{
        display:flex;
        align-items:center;
        justify-content:space-between;
        padding: 4px 4px 12px;
      }
      .study-modal-title{
        font-size: 20px;
        font-weight: 900;
        letter-spacing: 0.5px;
        color: var(--text, #2d3436);
      }
      .study-close{
        width: 38px;
        height: 38px;
        border-radius: 14px;
        border: 2px solid rgba(0,0,0,0.1);
        background: rgba(255,255,255,0.7);
        cursor: pointer;
        font-size: 18px;
        font-weight: 900;
        line-height: 1;
        display:flex;
        align-items:center;
        justify-content:center;
      }
      .study-close:hover{ transform: scale(1.03); }

      .big-card-wrap{
        display:flex;
        align-items:center;
        justify-content:center;
        padding: 6px 6px 10px;
      }
      .big-card{
        width: min(620px, 88vw);
        height: 240px;
        border-radius: 24px;
        cursor: pointer;
        perspective: 1200px;
      }
      .big-card-inner{
        width:100%;
        height:100%;
        border-radius: 24px;
        position: relative;
        transform-style: preserve-3d;
        transition: transform 0.6s ease;
      }
      .big-card.flipped .big-card-inner{ transform: rotateY(180deg); }

      .big-card-face{
        position:absolute;
        inset:0;
        border-radius:24px;
        display:flex;
        align-items:center;
        justify-content:center;
        padding: 18px;
        backface-visibility: hidden;
        text-align:center;
        font-size: 22px;
        font-weight: 900;
        color: var(--text, #2d3436);
        border: 3px solid rgba(9, 132, 227, 0.25);
        box-shadow: 0 10px 25px rgba(0,0,0,0.12);
        background: rgba(116, 185, 255, 0.22);
      }
      .big-card-back{
        transform: rotateY(180deg);
        border-color: rgba(108, 92, 231, 0.25);
        background: rgba(162, 155, 254, 0.22);
      }

      .card-hint{
        text-align:center;
        font-size: 12px;
        color: rgba(45,52,54,0.65);
        font-weight: 700;
        margin-top: 4px;
      }

      .nav-row{
        display:flex;
        align-items:center;
        justify-content:center;
        gap: 10px;
        margin-top: 10px;
      }
      .nav-btn{
        width: 44px;
        height: 44px;
        border-radius: 16px;
        border: 2px solid rgba(0,0,0,0.12);
        background: rgba(255,255,255,0.8);
        cursor: pointer;
        font-size: 18px;
        font-weight: 900;
        display:flex;
        align-items:center;
        justify-content:center;
      }
      .nav-btn:hover{ transform: scale(1.03); }
      .nav-btn:disabled{
        opacity: 0.4;
        cursor: not-allowed;
        transform: none;
      }

      .chip-strip{
        margin-top: 12px;
        padding: 10px 10px 4px;
        display:flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content:center;
        max-height: 140px;
        overflow:auto;
      }
      .study-chip{
        min-width: 34px;
        height: 34px;
        padding: 0 10px;
        border-radius: 12px;
        display:flex;
        align-items:center;
        justify-content:center;
        font-weight: 900;
        font-size: 12px;
        cursor:pointer;
        border: 2px solid rgba(162, 155, 254, 0.35);
        background: rgba(162, 155, 254, 0.18);
        color: var(--text, #2d3436);
        user-select:none;
      }
      .study-chip.active{
        border-color: rgba(9, 132, 227, 0.55);
        background: rgba(116, 185, 255, 0.35);
      }
    `;
    document.head.appendChild(style);
  }

  function ensureModalDOM() {
    if (document.getElementById(MODAL_ID)) return;

    const overlay = document.createElement("div");
    overlay.id = MODAL_ID;

    overlay.innerHTML = `
      <div class="study-modal" role="dialog" aria-modal="true" aria-label="Study flashcards">
        <div class="study-modal-header">
          <div class="study-modal-title">Flashcards</div>
          <button class="study-close" id="study-close-btn" aria-label="Close">✕</button>
        </div>

        <div class="big-card-wrap">
          <div class="big-card" id="big-card">
            <div class="big-card-inner">
              <div class="big-card-face" id="big-card-front"></div>
              <div class="big-card-face big-card-back" id="big-card-back"></div>
            </div>
          </div>
        </div>

        <div class="card-hint">Click the card to flip • Use arrows or tap a number</div>

        <div class="nav-row">
          <button class="nav-btn" id="study-prev" aria-label="Previous">◀</button>
          <button class="nav-btn" id="study-next" aria-label="Next">▶</button>
        </div>

        <div class="chip-strip" id="study-chip-strip"></div>
      </div>
    `;

    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeStudy();
    });

    document.body.appendChild(overlay);
  }

  function getDeck() {
    return Array.isArray(window.deck) ? window.deck : [];
  }

  async function ensureDeckLoaded() {
    // If deck already populated, do nothing
    if (getDeck().length > 0) return;

    // Try to load from backend on-demand
    try {
      const r = await fetch("/api/flashcards", { credentials: "include" });
      const data = await r.json().catch(() => []);
      if (r.ok && Array.isArray(data)) {
        window.deck = data.sort((a, b) => (a.number || 0) - (b.number || 0));
        if (typeof window.currentIndex !== "number") window.currentIndex = 0;
      }
    } catch (_) {
      // swallow; UI will show "No cards yet"
    }
  }

  function clampIndex(i) {
    const d = getDeck();
    if (d.length === 0) return 0;
    if (i < 0) return 0;
    if (i >= d.length) return d.length - 1;
    return i;
  }

  function setActiveChip() {
    const strip = document.getElementById("study-chip-strip");
    if (!strip) return;
    strip.querySelectorAll(".study-chip").forEach((c) => c.classList.remove("active"));
    const idx = window.currentIndex || 0;
    const active = strip.querySelector(`.study-chip[data-idx="${idx}"]`);
    if (active) active.classList.add("active");
  }

  function renderChipStrip() {
    const strip = document.getElementById("study-chip-strip");
    if (!strip) return;

    const d = getDeck();
    strip.innerHTML = "";

    d.forEach((card, idx) => {
      const chip = document.createElement("div");
      chip.className = "study-chip";
      chip.dataset.idx = String(idx);
      chip.textContent = String(card.number ?? (idx + 1));
      chip.onclick = () => {
        window.currentIndex = idx;
        renderBigCard();
      };
      strip.appendChild(chip);
    });

    setActiveChip();
  }

  function renderBigCard() {
    const d = getDeck();

    const front = document.getElementById("big-card-front");
    const back  = document.getElementById("big-card-back");
    const bigCard = document.getElementById("big-card");
    const prevBtn = document.getElementById("study-prev");
    const nextBtn = document.getElementById("study-next");

    if (!front || !back || !bigCard) return;

    if (d.length === 0) {
      front.textContent = "No cards yet";
      back.textContent  = "Add some cards first!";
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      renderChipStrip();
      return;
    }

    window.currentIndex = clampIndex(window.currentIndex || 0);
    const card = d[window.currentIndex];

    bigCard.classList.remove("flipped");
    front.textContent = card.front ?? "";
    back.textContent  = card.back ?? "";

    if (prevBtn) prevBtn.disabled = window.currentIndex <= 0;
    if (nextBtn) nextBtn.disabled = window.currentIndex >= d.length - 1;

    setActiveChip();
  }

  async function openStudy() {
    ensureModalStyles();
    ensureModalDOM();

    // ✅ FIX: load deck if it hasn't finished loading yet
    await ensureDeckLoaded();

    const overlay = document.getElementById(MODAL_ID);
    if (!overlay) return;

    overlay.classList.add("open");

    const closeBtn = document.getElementById("study-close-btn");
    const prevBtn = document.getElementById("study-prev");
    const nextBtn = document.getElementById("study-next");
    const bigCard = document.getElementById("big-card");

    if (closeBtn) closeBtn.onclick = closeStudy;
    if (prevBtn) prevBtn.onclick = () => { window.currentIndex = clampIndex((window.currentIndex || 0) - 1); renderBigCard(); };
    if (nextBtn) nextBtn.onclick = () => { window.currentIndex = clampIndex((window.currentIndex || 0) + 1); renderBigCard(); };

    if (bigCard) bigCard.onclick = () => bigCard.classList.toggle("flipped");

    document.addEventListener("keydown", onKeyDown);

    renderChipStrip();
    renderBigCard();
  }

  function closeStudy() {
    const overlay = document.getElementById(MODAL_ID);
    if (!overlay) return;
    overlay.classList.remove("open");
    document.removeEventListener("keydown", onKeyDown);
  }

  function onKeyDown(e) {
    const overlay = document.getElementById(MODAL_ID);
    if (!overlay || !overlay.classList.contains("open")) return;

    if (e.key === "Escape") return closeStudy();
    if (e.key === "ArrowLeft") { window.currentIndex = clampIndex((window.currentIndex || 0) - 1); return renderBigCard(); }
    if (e.key === "ArrowRight") { window.currentIndex = clampIndex((window.currentIndex || 0) + 1); return renderBigCard(); }
    if (e.key === " " || e.key === "Enter") {
      const bigCard = document.getElementById("big-card");
      if (bigCard) bigCard.classList.toggle("flipped");
    }
  }

  window.openStudy = openStudy;
  window.closeStudy = closeStudy;

  function wireStartButton() {
    const btn = document.getElementById(START_BTN_ID);
    if (!btn) return;
    btn.addEventListener("click", (e) => { e.preventDefault(); openStudy(); });
  }

  document.addEventListener("DOMContentLoaded", () => {
    ensureModalStyles();
    ensureModalDOM();
    wireStartButton();
  });
})();
