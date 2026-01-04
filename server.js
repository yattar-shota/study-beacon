import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import { WebSocketServer } from 'ws'

const app = new Hono()

// 1. Serve the Website (Public folder)
app.use('/*', serveStatic({ root: './public' }))

// 2. Start the HTTP Server
const port = 3000
console.log(`Study Beacon Server running on http://localhost:${port}`)

// We capture the "server" instance so we can attach WebSockets to it
const server = serve({
  fetch: app.fetch,
  port
})

// 3. ATTACH WEBSOCKETS
// We build the WebSocket server on top of the HTTP server
const wss = new WebSocketServer({ server })

// This Set stores only the sockets of people currently "FOCUSED"
const studyingClients = new Set();

// 4. THE REAL-TIME LOGIC
wss.on('connection', (ws) => {
  console.log('New client connected!');

  // A. Listen for messages from the browser
  ws.on('message', (message) => {
    // We expect a simple text: "START" or "STOP"
    const command = message.toString();

    if (command === 'START') {
      studyingClients.add(ws); // Add this specific connection to the list
      broadcastUpdate();       // Tell everyone the new count
    } 
    else if (command === 'STOP') {
      studyingClients.delete(ws); // Remove them
      broadcastUpdate();
    }
  });

  // B. Handle Disconnects (The "Ghost" Fix)
  // If the user closes the tab, this triggers INSTANTLY.
  ws.on('close', () => {
    console.log('Client disconnected');
    studyingClients.delete(ws); // Auto-remove them
    broadcastUpdate();          // Tell everyone immediately
  });
});

// 5. THE BROADCAST FUNCTION
// This shouts the new count to every connected user
function broadcastUpdate() {
  const count = studyingClients.size;
  
  // We need to tell EVERYONE, not just the people studying
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // 1 means "Open"
      client.send(JSON.stringify({ activeCount: count }));
    }
  });
}
