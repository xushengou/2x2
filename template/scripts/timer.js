// --- GLOBAL STATE ---
let secondsLeft = 1500;
let initialSeconds = 1500;
let timerId = null;
let isRunning = false;
window.coins = window.coins || 0; // Fallback if coins aren't loaded yet

// 1. TIMER LOGIC (H:MM:SS + Reset)
function updateClockUI() {
    const h = Math.floor(secondsLeft / 3600);
    const m = Math.floor((secondsLeft % 3600) / 60);
    const s = secondsLeft % 60;

    const str = h > 0 
        ? `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}` 
        : `${m}:${s < 10 ? '0' : ''}${s}`;

    document.getElementById('timer-display').innerText = str;
    document.getElementById('focus-big-timer').innerText = str;
}

function manualTimerUpdate() {
    if (isRunning) return;
    const val = document.getElementById('timer-input').value;
    if (val && val > 0) {
        secondsLeft = Math.floor(val * 60);
        initialSeconds = secondsLeft;
        updateClockUI(); // Immediate update while typing
    }
}

function startTimer() {
    const btn = document.getElementById('timer-play-btn');
    if (isRunning) {
        clearInterval(timerId);
        isRunning = false;
        btn.innerText = "▶ Start";
    } else {
        if (secondsLeft <= 0) return;
        isRunning = true;
        btn.innerText = "⏸ Pause";
        timerId = setInterval(() => {
            if (secondsLeft > 0) {
                secondsLeft--;
                updateClockUI();
            } else {
                finishSession();
            }
        }, 1000);
    }
}

function resetTimer() {
    exitEverything();
    const val = document.getElementById('timer-input').value;
    secondsLeft = (val > 0) ? Math.floor(val * 60) : 1500;
    initialSeconds = secondsLeft;
    updateClockUI();
}

// 2. FOCUS MODE & COIN LOGIC

function focusMode() {
    if (!isRunning) startTimer();
    document.getElementById('focus-overlay').style.display = 'flex';
    if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
    }
}

function exitEverything() {
    clearInterval(timerId);
    isRunning = false;
    document.getElementById('timer-play-btn').innerText = "▶ Start";
    document.getElementById('focus-overlay').style.display = 'none';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    updateClockUI();
}

async function finishSession() {
    // 2 coins per focused minute
    const reward = Math.floor(initialSeconds / 60) * 2;
    exitEverything();
    
    alert(`Focus complete! 🌟 You earned ${reward} coins.`);
    await addCoins(reward);
}

// 3. Backend sync for flask and firebase
async function addCoins(amount) {
    window.coins += amount;
    const coinEl = document.getElementById('coin-count');
    if (coinEl) coinEl.innerText = window.coins;

    // Sync to Firebase
    try {
        await fetch("/api/pet/update", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ coins: window.coins })
        });
    } catch (e) {
        console.warn("Coin sync failed.");
    }
}

function toggleProfile(event) {
    // Stop the click from closing the menu immediately
    event.stopPropagation();
    
    const popup = document.getElementById('profile-popup');
    popup.classList.toggle('show');
}

// Close the menu if user clicks ANYWHERE else on the screen
window.addEventListener('click', function(e) {
    const popup = document.getElementById('profile-popup');
    const icon = document.querySelector('.profile-icon');
        if (popup && popup.classList.contains('show')) {
        if (!popup.contains(e.target) && e.target !== icon) {
            popup.classList.remove('show');
        }
    }
});