(() => {
  if (typeof window.coins === 'undefined') window.coins = 0;

  let secondsLeft = 0;
  let totalDuration = 0; 
  let intervalId = null;
  let running = false;

  const $ = (id) => document.getElementById(id);
  function pad2(n) { return String(n).padStart(2, "0"); }
  function formatHHMMSS(totalSeconds) {
    totalSeconds = Math.max(0, Math.floor(totalSeconds || 0));
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }

  function setDisplay() {
    const str = formatHHMMSS(secondsLeft);
    const main = $("timer-display");
    const big = $("focus-big-timer");
    if (main) main.innerText = str;
    if (big) big.innerText = str;
  }

  function stopInterval() {
    if (intervalId) { clearInterval(intervalId); intervalId = null; }
    running = false;
    const btn = $("timer-play-btn");
    if (btn) btn.innerText = "▶ Start";
  }

  // Exit and reward 
  async function forceExitAndReward(naturalFinish) {
    const overlay = $("focus-overlay");
    const isFocusMode = overlay && overlay.style.display === "flex";

    if (overlay) overlay.style.display = "none";

    try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
    } catch (e) { console.warn("Fullscreen exit handled:", e); }

    stopInterval();
    secondsLeft = 0;
    setDisplay();

    if (naturalFinish) {
        
        // 1 Coin every 10 seconds
        let coinsEarned = Math.floor(totalDuration / 10);

        // Double coins for Focus Mode
        if (isFocusMode) {
            coinsEarned = coinsEarned * 2;
        }

        // MINIMUM: If they tried for at least 5 seconds then give 1 coin is given
        if (coinsEarned < 1 && totalDuration >= 5) coinsEarned = 1;

        if (coinsEarned > 0) {
            window.coins += coinsEarned;
            
            const coinEl = $("coin-count");
            if (coinEl) coinEl.innerText = window.coins;

            setTimeout(() => {
                let msg = `🔥 Session Complete!\n\nYou earned ${coinsEarned} coins!`;
                if (isFocusMode) msg += `\n(2x Bonus applied for Focus Mode)`;
                alert(msg);
            }, 200);

            if (typeof syncToBackend === "function") syncToBackend();
        }
    }
  }

  // Timer loop
  function startInterval() {
    if (secondsLeft <= 0) return;

    if (!running) {
        if (totalDuration === 0 || secondsLeft > totalDuration) {
            totalDuration = secondsLeft;
        }
    }

    running = true;
    const btn = $("timer-play-btn");
    if (btn) btn.innerText = "⏸ Pause";

    if (intervalId) clearInterval(intervalId);

    intervalId = setInterval(() => {
      if (secondsLeft > 0) {
        secondsLeft -= 1;
        setDisplay();
      }
      if (secondsLeft <= 0) {
        forceExitAndReward(true);
      }
    }, 1000);
  }

  // public function
  window.focusManualTimerUpdate = function() {
    if (running) return;
    const input = $("timer-input");
    const val = input ? parseFloat(input.value) : 0;
    if (!val || val <= 0) return;
    
    secondsLeft = Math.floor(val * 60);
    totalDuration = secondsLeft; 
    setDisplay();
  };

  window.focusToggleTimer = function() {
    if (running) {
      stopInterval();
    } else {
      if (secondsLeft <= 0) {
        const input = $("timer-input");
        const val = input ? parseFloat(input.value) : 0;
        if (val && val > 0) {
            secondsLeft = Math.floor(val * 60);
            totalDuration = secondsLeft;
        }
      }
      startInterval();
    }
  };

  // reset function
  window.focusResetTimer = function() {
    stopInterval();
    secondsLeft = 0;
    totalDuration = 0;
    setDisplay();
    // reset the text box
    const input = $("timer-input");
    if (input) {
        input.value = ""; 
    }
  };

  window.focusEnterMode = async function() {
    const overlay = $("focus-overlay");
    if (overlay) overlay.style.display = "flex";
    if (!running && secondsLeft > 0) startInterval();

    try {
      const elem = document.documentElement;
      if (elem.requestFullscreen) await elem.requestFullscreen();
      else if (elem.webkitRequestFullscreen) elem.webkitRequestFullscreen();
    } catch (e) { console.log("Fullscreen blocked:", e); }
  };

  window.focusExitMode = function() {
    forceExitAndReward(false);
  };

  document.addEventListener("DOMContentLoaded", () => {
    setDisplay();
    const input = $("timer-input");
    
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          window.focusToggleTimer();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const overlay = $("focus-overlay");
        if (overlay && overlay.style.display === "flex") {
            window.focusExitMode(); 
        }
      }
    });
  });
})();