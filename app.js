// App State
const state = {
    blade_max_uses: 10,
    blade_uses_left: 10,
    spare_blades: 2
};

// Optimizacion: Constantes calculadas una sola vez
const RADIUS = 80;
const CIRCUMFERENCE = RADIUS * 2 * Math.PI;
const STORAGE_KEY = 'razor_state';

// Initialization
function init() {
    loadState();
    els.progressCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
    setupEventListeners();
    updateUI();
}

function loadState() {
    const savedState = localStorage.getItem(STORAGE_KEY);
    if (savedState) {
        Object.assign(state, JSON.parse(savedState));
    } else {
        saveState(); // First time launch, save default state
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// UI Elements
const els = {
    usesLeft: document.getElementById('usesLeft'),
    spareCount: document.getElementById('spareBladesCount'),
    btnShave: document.getElementById('btnShave'),
    btnShaveIcon: document.querySelector('#btnShave .icon'),
    btnReplace: document.getElementById('btnReplaceBlade'),
    buyWarning: document.getElementById('buyWarning'),
    progressCircle: document.getElementById('progressCircle'),
    toast: document.getElementById('toast'),

    // Modal
    modal: document.getElementById('settingsModal'),
    btnAddSpares: document.getElementById('btnAddSpares'),
    btnCancelSettings: document.getElementById('btnCancelSettings'),
    btnSaveSettings: document.getElementById('btnSaveSettings'),
    inputMaxUses: document.getElementById('inputMaxUses'),
    inputAddSpares: document.getElementById('inputAddSpares')
};

// Event Listeners
function setupEventListeners() {
    els.btnShave.addEventListener('click', handleShave);
    els.btnReplace.addEventListener('click', handleReplaceBlade);

    // Modal events
    els.btnAddSpares.addEventListener('click', openSettings);
    els.btnCancelSettings.addEventListener('click', closeSettings);
    els.btnSaveSettings.addEventListener('click', saveSettings);

    // Close modal on outside click
    els.modal.addEventListener('click', (e) => {
        if (e.target === els.modal) closeSettings();
    });
}

// Core Logic
function handleShave() {
    if (state.blade_uses_left > 0) {
        state.blade_uses_left--;
        saveState();
        updateUI();

        if (state.blade_uses_left === 0) {
            showToast("La hoja ya no tiene usos.");
        } else {
            showToast("Afeitado registrado.");
        }
    } else {
        showToast("No puedes afeitarte, primero cambia la hoja.");

        // Shake animation for the button to indicate error via CSS class
        els.btnShave.classList.remove('shake');
        // trigger reflow para reiniciar la animacion si cliquean rapido
        void els.btnShave.offsetWidth;
        els.btnShave.classList.add('shake');
    }
}

function handleReplaceBlade() {
    if (state.spare_blades > 0) {
        if (confirm("¿Reemplazar hoja?")) {
            state.spare_blades--;
            state.blade_uses_left = state.blade_max_uses;
            saveState();
            updateUI();
            showToast("🔄 ¡Hoja nueva instalada!");
        }
    } else {
        showToast("❌ No quedan repuestos. ¡Compra más! ❌");
    }
}

function openSettings() {
    els.inputMaxUses.value = state.blade_max_uses;
    els.inputAddSpares.value = 0; // Default zero to add
    els.modal.classList.remove('hidden');
    // usar rAF para el repaint seguro de la animacion de la UI
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            els.modal.classList.add('visible');
        });
    });
}

function closeSettings() {
    els.modal.classList.remove('visible');
    setTimeout(() => els.modal.classList.add('hidden'), 300);
}

function saveSettings() {
    const addSpares = parseInt(els.inputAddSpares.value) || 0;
    const newMaxUses = parseInt(els.inputMaxUses.value) || 10;

    if (addSpares > 0) {
        state.spare_blades += addSpares;
    }

    if (newMaxUses !== state.blade_max_uses) {
        state.blade_max_uses = newMaxUses;
        // If they increased max capacity and we are full, maybe increment, but best to leave as is unless they just changed it.
        // If current uses is more than new max, cap it.
        if (state.blade_uses_left > state.blade_max_uses) {
            state.blade_uses_left = state.blade_max_uses;
        }
    }

    saveState();
    updateUI();
    closeSettings();
    showToast("💾 Cambios guardados. 💾");
}

let toastTimeout;
function showToast(msg) {
    clearTimeout(toastTimeout);
    els.toast.innerText = msg;
    els.toast.classList.add('show');
    toastTimeout = setTimeout(() => {
        els.toast.classList.remove('show');
    }, 3000);
}

// UI Rendering
function updateUI() {
    els.usesLeft.innerText = state.blade_uses_left;
    els.spareCount.innerText = state.spare_blades;

    // Update SVG Circle Progress
    const maxUses = state.blade_max_uses;
    const uses = state.blade_uses_left;
    const offset = CIRCUMFERENCE - (uses / maxUses) * CIRCUMFERENCE;

    els.progressCircle.style.strokeDashoffset = offset;

    // Circle Color Logic (Gradient from blue/green to red)
    let strokeColor = "#00f2fe"; // default blue
    if (uses === 0) {
        strokeColor = "#ff4b4b"; // dead red
    } else if (uses <= Math.ceil(maxUses * 0.2)) {
        strokeColor = "#f59e0b"; // warning orange
    }
    els.progressCircle.style.stroke = strokeColor;

    // Primary Button Styling
    if (uses === 0) {
        els.btnShave.classList.remove('btn-primary');
        els.btnShave.classList.add('btn-danger');
        els.btnShaveIcon.innerText = '⚠️ Sin usos restantes ⚠️';
    } else {
        els.btnShave.classList.remove('btn-danger');
        els.btnShave.classList.add('btn-primary');
        els.btnShaveIcon.innerText = 'Afeitar 🪒';
    }

    // Replace button highlights if dead but we have spares
    if (uses === 0 && state.spare_blades > 0) {
        els.btnReplace.classList.add('highlight');
    } else {
        els.btnReplace.classList.remove('highlight');
        // Limpiamos estilos residuales por si acaso estaban ahi
        els.btnReplace.style.background = '';
        els.btnReplace.style.color = '';
    }

    // Warning alert for 0 spares when current blade is dead, OR simply 0 spares and current blade is used
    if (state.spare_blades === 0 && state.blade_uses_left === 0) {
        els.buyWarning.classList.remove('hidden');
        els.buyWarning.innerText = "🚨 ¡RECUERDA COMPRAR REPUESTOS! La hoja murió y no quedan repuestos. 🚨";
    } else if (state.spare_blades === 0) {
        els.buyWarning.classList.remove('hidden');
        els.buyWarning.innerText = "⚠️ Estás usando la última hoja. ¡Recuerda comprar repuestos!";
    } else {
        els.buyWarning.classList.add('hidden');
    }
}

// Service Worker Registration para PWA Support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .catch(err => console.error('Service Worker fallback error:', err));
    });
}

// Bootstrap
document.addEventListener('DOMContentLoaded', init);
