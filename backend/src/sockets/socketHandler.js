/**
 * socketHandler.js — Socket.IO initialization and connection management
 * 
 * Sets up the Socket.IO server, handles client connections/disconnections,
 * and tracks connected client count for the metrics display.
 * 
 * Also manages:
 *   - Simulated market tick broadcast (every 2 seconds)
 *   - System metrics broadcast (every 5 seconds)
 */

const { Server } = require('socket.io');
const socketService = require('../services/socketService');
const logger = require('../utils/logger');

// Track connected clients for metrics
let connectedClients = 0;

// Track total events processed (for metrics display)
let totalEventsProcessed = 0;

// Base prices for simulated market data (Indian stock market symbols)
const BASE_PRICES = {
  RELIANCE: 2941.20,
  TCS:      3840.50,
  NIFTY50:  24210.00,
  INFY:     1502.75,
  HDFCBANK: 1725.60,
};

// Current simulated prices (will random-walk from base)
const currentPrices = { ...BASE_PRICES };

/**
 * Generates simulated market tick data.
 * Each tick is a random walk of ±0.5% from the current price.
 * This creates realistic-looking price movements for the dashboard ticker.
 * 
 * @returns {Array} Array of tick objects with symbol, price, and change %
 */
const generateMarketTicks = () => {
  return Object.entries(currentPrices).map(([symbol, price]) => {
    // Random walk: ±0.5% of current price
    const changePercent = (Math.random() - 0.5) * 1.0;
    const newPrice = +(price * (1 + changePercent / 100)).toFixed(2);
    currentPrices[symbol] = newPrice;

    return {
      symbol,
      price: newPrice,
      change: +changePercent.toFixed(2),
    };
  });
};

/**
 * Initializes Socket.IO server and binds event handlers.
 * @param {import('http').Server} httpServer - The Node.js HTTP server
 * @returns {import('socket.io').Server} The Socket.IO server instance
 */
const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    // Optimize for real-time trading data
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Store the IO instance globally via the singleton service
  socketService.setIO(io);

  /**
   * CONNECTION HANDLER
   * Fires when a new client connects via WebSocket.
   */
  io.on('connection', (socket) => {
    connectedClients++;
    totalEventsProcessed++;

    logger.socket(`Client connected: ${socket.id} (Total: ${connectedClients})`);

    // Send initial metrics to the newly connected client
    socket.emit('metrics_update', {
      connectedClients,
      uptime: process.uptime(),
      totalEvents: totalEventsProcessed,
      timestamp: new Date().toISOString(),
    });

    /**
     * DISCONNECT HANDLER
     * Tracks client departures and updates metrics.
     */
    socket.on('disconnect', (reason) => {
      connectedClients--;
      logger.socket(`Client disconnected: ${socket.id} — Reason: ${reason} (Total: ${connectedClients})`);

      // Broadcast updated client count to remaining clients
      io.emit('metrics_update', {
        connectedClients,
        uptime: process.uptime(),
        totalEvents: totalEventsProcessed,
        timestamp: new Date().toISOString(),
      });
    });
  });

  /**
   * SIMULATED MARKET FEED
   * Broadcasts fake market ticks every 2 seconds for dashboard realism.
   * In production, this would connect to NSE/BSE data feeds.
   */
  setInterval(() => {
    const ticks = generateMarketTicks();
    io.emit('market_tick', { ticks });
  }, 2000);

  /**
   * SYSTEM METRICS BROADCAST
   * Sends system health metrics every 5 seconds.
   */
  setInterval(() => {
    io.emit('metrics_update', {
      connectedClients,
      uptime: process.uptime(),
      totalEvents: totalEventsProcessed,
      timestamp: new Date().toISOString(),
    });
  }, 5000);

  logger.socket('Socket.IO server initialized');
  return io;
};

/**
 * Increments the global event counter.
 * Called by postgresListener when a DB notification is received.
 */
const incrementEventCount = () => {
  totalEventsProcessed++;
};

/**
 * Returns the current connected client count.
 * Used by the health endpoint.
 */
const getConnectedClients = () => connectedClients;

module.exports = { initSocket, incrementEventCount, getConnectedClients };
