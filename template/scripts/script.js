// ==========================================
// 1. SOUND SYSTEM (Guaranteed Fix)
// ==========================================
// Direct links to reliable servers. No local files needed.
const audio_eat = new Audio('https://www.soundjay.com/misc/sounds/apple-munch-01.mp3');
const audio_coin = new Audio('https://www.soundjay.com/misc/sounds/coins-in-hand-2.mp3');
const audio_click = new Audio('https://www.soundjay.com/button/sounds/button-3.mp3');

function playSound(name) {
    let s = null;
    if (name === 'eat') s = audio_eat;
    if (name === 'coin') s = audio_coin;
    if (name === 'click') s = audio_click;

    if (s) {
        s.currentTime = 0;
        s.volume = 0.5;
        s.play().catch(e => console.warn("Sound blocked:", e));
    }
}

// varaiable
let stats = { hunger: 100, hydration: 100, health: 100, happiness: 100 };
let timerInterval;
let secondsLeft = 1500; // 25 minute default
let isRunning = false;
let deck = []; // for flash cards
let currentIndex = 0;

// Sidebar
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    sidebar.classList.toggle('active');
    playSound('click');
}

//Sidebar menu open and close
function openSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    const isAlreadyOpen = target.style.display === 'block';
    // 2. Close all section
    document.querySelectorAll('.accordion-content').forEach(el => {
        el.style.display = 'none';
        el.classList.remove('active');
    });
    if (!isAlreadyOpen) {
        target.style.display = 'block';
        target.classList.add('active');
        if (typeof playSound === "function") playSound('click');
    }
}

// Focus mode overlay
function toggleFocusMode() {
    const overlay = document.getElementById('focus-overlay');
    if (overlay.classList.contains('hidden')) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }
}

function updateUI() {
    document.getElementById('coin-display').innerText = coins;
    document.getElementById('bar-hunger').style.width = stats.hunger + "%";
    document.getElementById('bar-hydro').style.width = stats.hydration + "%";
    document.getElementById('bar-health').style.width = stats.health + "%";
    document.getElementById('bar-happy').style.width = stats.happiness + "%";
}



function pokePet() {
    playSound('click');
    stats.happiness = Math.min(100, stats.happiness + 5);
    const pet = document.getElementById('pet-visual');
    pet.style.transform = "scale(1.2)";
    setTimeout(() => pet.style.transform = "scale(1)", 200);
    
    updateUI();
}

// Stats decay
setInterval(() => {
    stats.hunger = Math.max(0, stats.hunger - 1);
    stats.hydration = Math.max(0, stats.hydration - 1);
    stats.happiness = Math.max(0, stats.happiness - 1);
    
    if (stats.hunger === 0 || stats.hydration === 0) {
        stats.health = Math.max(0, stats.health - 2);
    }
    updateUI();
}, 3000);

// Timer system
function toggleTimer() {
    const btn = document.getElementById('timer-play-btn');
    
    if (isRunning) {
        clearInterval(timerInterval);
        isRunning = false;
        btn.innerText = "▶";
    } else {
        const input = document.getElementById('timer-input').value;
        if (secondsLeft <= 0 || secondsLeft === 1500) {
            secondsLeft = (input ? input : 25) * 60;
        }
        
        isRunning = true;
        btn.innerText = "⏸";
        
        timerInterval = setInterval(() => {
            secondsLeft--;
            updateTimerDisplay();
            
            if (secondsLeft <= 0) {
                clearInterval(timerInterval);
                playSound('coin');
                alert("Session Complete! +50 Coins");
                coins += 50;
                updateUI();
                isRunning = false;
                btn.innerText = "▶";
            }
        }, 1000);
    }
}

function updateTimerDisplay() {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    document.getElementById('timer-display').innerText = 
        `${m}:${s < 10 ? '0' : ''}${s}`;
}

// Chat
function sendMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value;
    if (!msg) return;

    const history = document.getElementById('chat-history');
    
    // User's bubble
    history.innerHTML += `<div class="chat-bubble chat-user">${msg}</div>`;
    input.value = "";
    playSound('click');

    // Pet reply
    setTimeout(() => {
        const replies = ["You can do it! 🌟", "Don't forget water! 💧", "Keep grinding! 📚"];
        const randomRep = replies[Math.floor(Math.random() * replies.length)];
        history.innerHTML += `<div class="chat-bubble chat-pet">${randomRep}</div>`;
        history.scrollTop = history.scrollHeight;
    }, 800);
}

// ==========================================
// TO-DO LIST LOGIC (With Firebase Sync)
// ==========================================

// 1. ADD TASK (Create)
async function addTask() {
    const input = document.getElementById('new-task');
    const val = input.value.trim();
    
    if (!val) return;

    // A. Optimistically create the row immediately
    const li = createTodoElement(val, null); // ID is null for now
    document.getElementById('task-list').appendChild(li);
    input.value = "";
    refreshSection('todo');

    // B. Send to Backend (Firebase)
    try {
        const response = await fetch("/api/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ todo_name: val, done: false })
        });
        
        if (response.ok) {
            const data = await response.json();
            // C. Attach the real Firebase ID to the DOM element
            li.dataset.id = data.id; 
        } else {
            console.warn("Failed to save task to server.");
        }
    } catch (e) {
        console.error("Network error saving task:", e);
    }
}

// ==========================================
// TO-DO LIST LOGIC (Fixed ID Sync)
// ==========================================

// 1. ADD TASK
async function addTask() {
    const input = document.getElementById('new-task');
    const val = input.value.trim();
    if (!val) return;

    // A. Create UI immediately (Optimistic)
    // We pass 'null' as ID initially because we don't have it yet
    const li = createTodoElement(val, null); 
    document.getElementById('task-list').appendChild(li);
    input.value = "";
    refreshSection('todo');

    // B. Send to Backend to get the real ID
    try {
        const response = await fetch("/api/todos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ todo_name: val, done: false })
        });
        
        if (response.ok) {
            const data = await response.json();
            console.log("Server assigned ID:", data.id); // Debug Log
            
            // C. Attach the ID to the HTML element
            // CRITICAL: We use 'todoId' to be consistent
            li.dataset.todoId = data.id; 
        } else {
            console.warn("Server refused to save task.");
            // Optional: Visual indicator that save failed
            li.style.borderLeft = "3px solid red";
        }
    } catch (e) {
        console.error("Network error saving task:", e);
    }
}

// Helper: Creates the Row
function createTodoElement(text, id) {
    const li = document.createElement('li');
    li.className = 'todo-item';
    
    // Store the ID in the dataset if we have it
    if (id) li.dataset.todoId = id; 

    const textSpan = document.createElement('span');
    textSpan.innerText = text;
    textSpan.style.flexGrow = "1";

    const checkbox = document.createElement('input');
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.onclick = (e) => e.stopPropagation(); 

    // CLICK LOGIC (Update)
    li.onclick = async function() {
        if (li.classList.contains('completed')) return;

        // 1. Mark as done visually
        checkbox.checked = true;
        checkbox.disabled = true;
        li.classList.add('completed');
        li.onclick = null; 

        // 2. Reward
        if (typeof coins !== 'undefined') {
            coins += 10;
            if (typeof updateUI === "function") updateUI();
        }

        // 3. Sync to Backend
        // We grab the ID we attached earlier
        const taskId = li.dataset.todoId;

        if (taskId) {
            console.log("Updating Task ID:", taskId);
            try {
                const r = await fetch(`/api/todos/${taskId}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ done: true })
                });
                if (!r.ok) console.warn("Failed to update task on server");
            } catch (e) {
                console.warn("Network error updating task.");
            }
        } else {
            console.warn("Task has no ID! (It might not have saved to server yet)");
        }
    };

    li.appendChild(textSpan);
    li.appendChild(checkbox);
    return li;
}

// 2. CLEAR COMPLETED (Delete)
async function clearCompleted() {
    const list = document.getElementById('task-list');
    const doneTasks = list.querySelectorAll('.todo-item.completed');
    
    if (doneTasks.length === 0) return;

    for (const task of doneTasks) {
        const taskId = task.dataset.todoId;
        task.remove(); // Remove visually

        // Delete from Server
        if (taskId) {
            try {
                await fetch(`/api/todos/${taskId}`, { method: "DELETE" });
            } catch (e) { console.warn("Delete failed:", e); }
        }
    }
    refreshSection('todo');
}

// 3. REFRESH SECTION
function refreshSection(id) {
    const content = document.getElementById(id);
    if (content) {
        content.style.maxHeight = content.scrollHeight + "px";
    }
}

// 4. LOAD TASKS ON STARTUP
// Call this function at the bottom of your file or in window.onload
async function loadTasks() {
    try {
        const res = await fetch("/api/todos");
        if (!res.ok) return;
        const tasks = await res.json();
        
        const list = document.getElementById('task-list');
        list.innerHTML = ""; 
        
        tasks.forEach(t => {
            // Note: Ensure your server returns 'id' (or 'doc_id')
            const li = createTodoElement(t.todo_name, t.id); 
            if (t.done) {
                li.classList.add('completed');
                li.querySelector('input').checked = true;
                li.querySelector('input').disabled = true;
            }
            list.appendChild(li);
        });
        refreshSection('todo');
    } catch(e) {
        console.log("Could not load tasks:", e);
    }
}

// Flashcard
function addCard() {
    const f = document.getElementById('input-front').value;
    const b = document.getElementById('input-back').value;
    if(f && b) {
        deck.push({front: f, back: b});
        alert("Card Added!");
        document.getElementById('input-front').value = "";
        document.getElementById('input-back').value = "";
    }
}

function modeStudy() {
    if(deck.length > 0) {
        document.getElementById('creator-ui').classList.add('hidden');
        document.getElementById('study-ui').classList.remove('hidden');
        updateCardView();
    } else {
        alert("Add cards first!");
    }
}

function updateCardView() {
    const c = deck[currentIndex];
    document.getElementById('card-front').innerText = c.front;
    document.getElementById('card-back').innerText = c.back;
    document.querySelector('.card').classList.remove('is-flipped');
}

function flipCard() {
    document.querySelector('.card').classList.toggle('is-flipped');
    playSound('click');
}

// Focus mode
function startFocusMode() {
    // Just incase if it fails, overlay gets moved to boy if it gets stuck in the sidebar 
    const overlay = document.getElementById('focus-overlay');
    if (overlay.parentNode !== document.body) {
        document.body.appendChild(overlay);
    }
    const input = document.getElementById('timer-input');
    const minutes = input && input.value ? parseInt(input.value) : 25;
    secondsLeft = minutes * 60;
    isRunning = true;
    
    // Text Update
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    const timeString = `${m}:${s < 10 ? '0' : ''}${s}`;
    document.getElementById('focus-big-timer').innerText = timeString;

    // Full Screen
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
        elem.requestFullscreen().catch(err => console.log("Full screen denied:", err));
    } else if (elem.webkitRequestFullscreen) { 
        elem.webkitRequestFullscreen();
    } else if (elem.msRequestFullscreen) { 
        elem.msRequestFullscreen();
    }

    overlay.classList.remove('hidden');
    
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        secondsLeft--;
        
        const m = Math.floor(secondsLeft / 60);
        const s = secondsLeft % 60;
        const displayTime = `${m}:${s < 10 ? '0' : ''}${s}`;
        
        document.getElementById('focus-big-timer').innerText = displayTime;
        if(document.getElementById('timer-display')) {
             document.getElementById('timer-display').innerText = displayTime;
        }
        
        if (secondsLeft <= 0) {
            stopFocusMode();
            alert("Focus Completed! +50 Coins");
            coins += 50;
            updateUI();
        }
    }, 1000);
}