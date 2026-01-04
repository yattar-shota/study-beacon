/**
 * @fileoverview Frontend logic for Study Beacon.
 * Handles WebSocket connection, stopwatch timing, and DOM updates.
 * @author Yattar
 */

// --- DOM Elements ---
const btn = document.getElementById('beaconBtn');
const text = document.getElementById('statusText');
const stopwatchDisplay = document.getElementById('stopwatch');

/**
 * Tracks the current study state of the user.
 * @type {boolean}
 */
let isStudying = false;

/**
 * Reference to the setInterval timer for the stopwatch.
 * @type {number|null}
 */
let stopwatchTimer = null;

/**
 * Timestamp when the current study session started.
 * @type {number}
 */
let startTime = 0;

// --- WebSocket Setup ---

/**
 * The WebSocket protocol (wss: for production/HTTPS, ws: for local/HTTP).
 * @type {string}
 */
const socketProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const socketUrl = `${socketProtocol}//${window.location.host}`;

/**
 * The WebSocket connection to the server.
 * @type {WebSocket}
 */
const socket = new WebSocket(socketUrl);

/**
 * Handles incoming messages from the server.
 * Updates the UI based on the active user count.
 * @param {MessageEvent} event - The WebSocket message event.
 */
socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    const count = data.activeCount;

    // Calculate how many 'others' are studying
    // If I am studying, I subtract myself (1) from the total count.
    let displayCount = count;
    if (isStudying) {
        displayCount = Math.max(0, count - 1);
    }

    // Update the Status Text
    if (isStudying) {
        if (displayCount === 0) {
            text.innerHTML = "You are the first light here.";
        } else {
            text.innerHTML = `<span class="count">${displayCount}</span> others are focusing with you.`;
        }
    } else {
        if (count > 0) {
            text.innerHTML = `<span class="count">${count}</span> people are studying right now. Join them.`;
        } else {
            text.innerText = "Tap to start studying";
        }
    }
};

/**
 * Updates the stopwatch display (HH:MM:SS).
 * Calculated by subtracting the start time from the current time.
 */
function updateStopwatch() {
    const now = Date.now();
    const diff = now - startTime;

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    // Format numbers to always have 2 digits (e.g., "05" instead of "5")
    stopwatchDisplay.innerText = 
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// --- Event Listeners ---

/**
 * Toggles the study state when the button is clicked.
 * Sends 'START' or 'STOP' signals to the server.
 */
btn.addEventListener('click', () => {
    isStudying = !isStudying;

    if (isStudying) {
        // --- State: FOCUS ---
        btn.classList.add('active');
        btn.innerText = "FOCUS";
        stopwatchDisplay.classList.add('active');
        
        if (socket.readyState === WebSocket.OPEN) {
            socket.send('START');
        }

        startTime = Date.now();
        updateStopwatch(); // Update immediately to avoid 1-second delay
        stopwatchTimer = setInterval(updateStopwatch, 1000);

    } else {
        // --- State: REST ---
        btn.classList.remove('active');
        btn.innerText = "OFF";
        stopwatchDisplay.classList.remove('active');
        text.innerText = "Rest well.";

        if (socket.readyState === WebSocket.OPEN) {
            socket.send('STOP');
        }

        clearInterval(stopwatchTimer);
        stopwatchDisplay.innerText = "00:00:00";
    }
});