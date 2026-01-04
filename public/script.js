// --- script.js (WebSocket Version) ---

// 1. Grab HTML Elements
const btn = document.getElementById('beaconBtn');
const text = document.getElementById('statusText');
const stopwatchDisplay = document.getElementById('stopwatch');

let isStudying = false;
let stopwatchTimer = null;
let startTime = 0;

// 2. CONNECT TO WEBSOCKET
// We connect to the same URL, but with 'ws://' instead of 'http://'
const socketProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const socketUrl = `${socketProtocol}//${window.location.host}`;
const socket = new WebSocket(socketUrl);

// 3. LISTEN FOR UPDATES (The "Phone Call")
// The server will send us data whenever the count changes
socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    const count = data.activeCount;

    // Logic: If I am studying, subtract myself to show "others"
    // If I am NOT studying, show the total count of people working
    let displayCount = count;
    if (isStudying) {
        displayCount = Math.max(0, count - 1);
    }

    // Update the Text
    if (isStudying) {
        if (displayCount === 0) {
            text.innerHTML = "You are the first light here.";
        } else {
            text.innerHTML = `<span class="count">${displayCount}</span> others are focusing with you.`;
        }
    } else {
        // When OFF, show how many are working right now
        if (count > 0) {
            text.innerHTML = `<span class="count">${count}</span> people are studying right now. Join them.`;
        } else {
            text.innerText = "Tap to start studying";
        }
    }
};

// 4. STOPWATCH LOGIC (Same as before)
function updateStopwatch() {
    const now = Date.now();
    const diff = now - startTime;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    stopwatchDisplay.innerText = 
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// 5. BUTTON CLICK HANDLER
btn.addEventListener('click', () => {
    isStudying = !isStudying;

    if (isStudying) {
        // --- TURN ON ---
        btn.classList.add('active');
        btn.innerText = "FOCUS";
        stopwatchDisplay.classList.add('active');
        
        // TELL SERVER: "I am starting!"
        if (socket.readyState === WebSocket.OPEN) {
            socket.send('START');
        }

        startTime = Date.now();
        updateStopwatch();
        stopwatchTimer = setInterval(updateStopwatch, 1000);

    } else {
        // --- TURN OFF ---
        btn.classList.remove('active');
        btn.innerText = "OFF";
        stopwatchDisplay.classList.remove('active');
        text.innerText = "Rest well.";

        // TELL SERVER: "I am stopping!"
        if (socket.readyState === WebSocket.OPEN) {
            socket.send('STOP');
        }

        clearInterval(stopwatchTimer);
        stopwatchDisplay.innerText = "00:00:00";
    }
});
