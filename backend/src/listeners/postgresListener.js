/**
 * postgresListener.js — THE MOST IMPORTANT FILE IN THE PROJECT
 * 
 * ============================================================================
 * This file implements the core of TradeFlow Engine's event-driven architecture.
 * ============================================================================
 * 
 * Architecture:
 *   PostgreSQL LISTEN/NOTIFY is a built-in pub/sub mechanism in Postgres.
 *   When a row changes in the `orders` table, the trigger fires pg_notify()
 *   on the 'order_updates' channel. This file LISTENs on that channel and
 *   broadcasts the event to all connected WebSocket clients via Socket.IO.
 * 
 * Why a dedicated Client (not Pool)?
 *   pg.Pool recycles connections after queries complete. LISTEN requires a
 *   persistent, long-lived connection that stays open indefinitely. If the
 *   connection is returned to the pool and reused, the LISTEN state is lost.
 *   Therefore, we use a standalone pg.Client with manual lifecycle management.
 * 
 * Reconnection Strategy:
 *   Uses exponential backoff to handle database restarts, network blips, etc.
 *   This mirrors production practices where trading systems must be resilient
 *   to infrastructure failures without human intervention.
 * 
 * Flow:
 *   DB Change → Trigger → pg_notify('order_updates', payload)
 *                                    ↓
 *                          This listener (LISTEN)
 *                                    ↓
 *                          socketService.getIO().emit('order_event', payload)
 *                                    ↓
 *                          All connected React dashboards update instantly
 */

const { Client } = require('pg');
const socketService = require('../services/socketService');
const logger = require('../utils/logger');

// Track reconnection attempts for exponential backoff
let reconnectAttempts = 0;
const MAX_RECONNECT_DELAY = 30000; // Cap at 30 seconds
let listenerClient = null;

/**
 * Calculates reconnection delay using exponential backoff.
 * Starts at 1s, doubles each attempt, caps at 30s.
 * @returns {number} Delay in milliseconds
 */
const getReconnectDelay = () => {
  const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), MAX_RECONNECT_DELAY);
  reconnectAttempts++;
  return delay;
};

/**
 * Starts the PostgreSQL LISTEN client.
 * Creates a dedicated, long-lived connection to PostgreSQL
 * and subscribes to the 'order_updates' notification channel.
 */
const startListener = async () => {
  // Build connection config from environment variables
  const clientConfig = {
    host:     process.env.DB_HOST     || 'localhost',
    port:     parseInt(process.env.DB_PORT, 10) || 5432,
    user:     process.env.DB_USER     || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME     || 'tradeflow',
  };

  try {
    // Create a dedicated client (NOT a pool connection)
    listenerClient = new Client(clientConfig);
    await listenerClient.connect();

    // Subscribe to the notification channel
    await listenerClient.query('LISTEN order_updates');

    logger.notify('PostgreSQL LISTEN active on channel: order_updates');
    logger.notify('Waiting for database events...');

    // Reset reconnect counter on successful connection
    reconnectAttempts = 0;

    /**
     * NOTIFICATION HANDLER
     * Fires every time pg_notify('order_updates', ...) is called by the trigger.
     * Parses the JSON payload and broadcasts it to all Socket.IO clients.
     */
    listenerClient.on('notification', (msg) => {
      try {
        const payload = JSON.parse(msg.payload);

        logger.notify(
          `[${payload.operation}] Order #${payload.data.id} — ` +
          `${payload.data.symbol} — Status: ${payload.data.status}`
        );

        // Broadcast to ALL connected Socket.IO clients
        const io = socketService.getIO();
        io.emit('order_event', payload);
      } catch (parseErr) {
        logger.error('Failed to parse notification payload:', parseErr.message);
      }
    });

    /**
     * ERROR HANDLER
     * Handles connection drops, network failures, etc.
     * Initiates reconnection with exponential backoff.
     */
    listenerClient.on('error', (err) => {
      logger.error('PostgreSQL listener connection error:', err.message);
      scheduleReconnect();
    });

    /**
     * END HANDLER
     * Fires when the connection is closed (gracefully or unexpectedly).
     */
    listenerClient.on('end', () => {
      logger.warn('PostgreSQL listener connection ended. Scheduling reconnect...');
      scheduleReconnect();
    });

  } catch (err) {
    logger.error('Failed to start PostgreSQL listener:', err.message);
    scheduleReconnect();
  }
};

/**
 * Schedules a reconnection attempt with exponential backoff.
 * Ensures the listener recovers from transient failures automatically.
 */
const scheduleReconnect = () => {
  const delay = getReconnectDelay();
  logger.warn(`Reconnecting PostgreSQL listener in ${delay / 1000}s (attempt ${reconnectAttempts})...`);
  setTimeout(() => startListener(), delay);
};

/**
 * Gracefully closes the listener connection.
 * Called during server shutdown to prevent hanging connections.
 */
const stopListener = async () => {
  if (listenerClient) {
    try {
      await listenerClient.end();
      logger.notify('PostgreSQL listener disconnected gracefully');
    } catch (err) {
      logger.error('Error closing listener:', err.message);
    }
  }
};

module.exports = { startListener, stopListener };
