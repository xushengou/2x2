// 1. PET CONFIGURATION
const PET_ASSETS = {
    light: {
        static: "/assets/cat-static-light.png",
        eating: "/assets/cat-eating-light.gif",
        petting: "/assets/cat-petting-light.gif"
    },
    dark: {
        static: "/assets/cat-static-dark.png",
        eating: "/assets/cat-eating-dark.gif",
        petting: "/assets/cat-petting-dark.gif"
    }
};

let isPoking = false;
const preloadedImages = [];

function preloadPetAssets() {
    for (const theme in PET_ASSETS) {
        for (const type in PET_ASSETS[theme]) {
            const imgPath = PET_ASSETS[theme][type];
            
            const img = new Image();
            img.src = imgPath;
            preloadedImages.push(img);
            
            console.log(`Preloading: ${theme} ${type} -> ${imgPath}`);
        }
    }
}

preloadPetAssets();

// 2. CORE PET FUNCTIONS

/**
 * Handles feeding/buying items.
 * Triggered by shop cards in your HTML.
 */
function getActivePath(type) {
    const isDark = document.body.classList.contains('dark-mode');
    const theme = isDark ? 'dark' : 'light';
    return PET_ASSETS[theme][type];
}

function toggleDarkMode() {
    document.body.classList.toggle('dark-mode');
    
    const petImg = document.getElementById('pet-img');
    if (petImg) {
        petImg.src = getActivePath('static');
    }

    if (typeof playSound === 'function') playSound('click');
}

// THE BUY FUNCTION
function buy(type, amount, price) {
    if (typeof coins === 'undefined' || typeof stats === 'undefined') {
        console.error("Critical Error: 'coins' or 'stats' variables are missing!");
        return;
    }

    if (coins >= price) {
        coins -= price; 
        
        if (stats[type] !== undefined) {
            stats[type] = Math.min(100, stats[type] + amount);
        }
        
        // Handle Animation with Theme detection
        const petImg = document.getElementById('pet-img');
        if (petImg) {
            petImg.src = getActivePath('eating'); // Dynamic path
            
            setTimeout(() => {
                petImg.src = getActivePath('static'); 
            }, 2500);
        }

        if (typeof playSound === 'function') playSound('eat');
        if (typeof updateUI === 'function') updateUI();
        if (typeof savePetData === 'function') savePetData();

    } else {
        alert(`You need ${price}💰 for this! (Current: ${coins}💰)`);
    }
}

function handleHappinessReward() {
    const now = Date.now();
    // 60,000 ms = 1 minute
    if (now - lastHappinessTime >= 60000) {
        stats.happiness = Math.min(100, stats.happiness + 5);
        lastHappinessTime = now;
        
        showPetMessage("+5 Happiness! ❤️");
        
        if (typeof updateUI === 'function') updateUI();
    } else {
        const remaining = Math.ceil((60000 - (now - lastHappinessTime)) / 1000);
        console.log(`Happiness reward on cooldown: ${remaining}s left.`);
    }
}
/**
 * Increases happiness when the pet image is clicked.
 */
// Global variables for tracking
let lastHappinessTime = 0; 
let isAnimating = false;    

function pokePet() {
    if (isAnimating) return; // spam check
    isAnimating = true;

    const petImg = document.getElementById('pet-img');
    if (petImg) {
        // Grabs the correct petting GIF for the current mode
        petImg.src = getActivePath('petting');

        setTimeout(() => {
            petImg.src = getActivePath('static');
            isAnimating = false;
        }, 1000);
    }
    
    // Reward happiness only if 1 min has passed (your previous logic)
    handleHappinessReward(); 
}

/*
// Helper to update the speech bubble
function showPetMessage(text) {
    const bubble = document.getElementById('pet-msg');
    if (bubble) {
        bubble.innerText = text;
        setTimeout(() => {
            bubble.innerText = "Hi! I'm ready to learn!";
        }, 2000);
    }
}
    */