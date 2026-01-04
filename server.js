/**
 * @fileoverview Backend server for Study Beacon.
 * Uses Hono for HTTP handling and 'ws' for WebSocket real-time communication.
 * @author Shota
 */

import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import { WebSocketServer, WebSocket } from 'ws'

const app = new Hono()

/**
 * Serve static frontend files from the 'public' directory.
 */
app.use('/*', serveStatic({ root: './public' }))

/**
 * The port number for the server.
 * Uses the environment variable PORT if available (required for Render/Heroku),
 * otherwise defaults to 3000 for local development.
 * @type {number|string}
 */
const port = process.env.PORT || 3000

console.log(`Study Beacon Server running on port ${port}`)

/**
 * The HTTP server instance.
 * @type {import('http').Server}
 */
const server = serve({
  fetch: app.fetch,
  port: Number(port)
})

/**
 * The WebSocket Server instance attached to the HTTP server.
 * @type {WebSocketServer}
 */
const wss = new WebSocketServer({ server })

/**
 * A Set containing the WebSocket connections of users who are currently "Studying".
 * We use a Set for O(1) lookups and automatic uniqueness.
 * @type {Set<WebSocket>}
 */
const studyingClients = new Set();

/**
 * Broadcasts the current count of active students to all connected clients.
 * This ensures every user's screen is updated in real-time.
 * @returns {void}
 */
function broadcastUpdate() {
  const count = studyingClients.size;
  
  wss.clients.forEach((client) => {
    // Only send to clients with an OPEN connection
    if (client.readyState === 1) { 
      client.send(JSON.stringify({ activeCount: count }));
    }
  });
}

// --- WebSocket Event Handlers ---

wss.on('connection', (ws) => {
  console.log('New client connected');

  /**
   * Handles incoming messages from clients.
   * @param {Buffer|string} message - The message received (expecting 'START' or 'STOP').
   */
  ws.on('message', (message) => {
    const command = message.toString();

    if (command === 'START') {
      studyingClients.add(ws);
      broadcastUpdate();
    } 
    else if (command === 'STOP') {
      studyingClients.delete(ws);
      broadcastUpdate();
    }
  });

  /**
   * Handles client disconnection.
   * Automatically removes the user from the active list to prevent "ghost" counts.
   */
  ws.on('close', () => {
    if (studyingClients.has(ws)) {
      studyingClients.delete(ws);
      broadcastUpdate();
    }
  });
});