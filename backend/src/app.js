/**
 * app.js — Express application setup
 * 
 * Configures Express middleware, routes, and error handling.
 * Separated from server.js to allow testing without starting HTTP server.
 */

const express = require('express');
const cors = require('cors');
const orderRoutes = require('./routes/orderRoutes');
const auditRoutes = require('./routes/auditRoutes');
const errorHandler = require('./middleware/errorMiddleware');
const { getConnectedClients } = require('./sockets/socketHandler');

const app = express();

// ── Middleware ────────────────────────────────────────────────────────
// Parse JSON request bodies (for POST/PUT operations)
app.use(express.json());

// Enable CORS for the React frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
}));

// ── Routes ───────────────────────────────────────────────────────────
app.use('/api/orders',     orderRoutes);
app.use('/api/audit-logs', auditRoutes);

/**
 * GET /health — System health check endpoint
 * Returns server status, uptime, and connected client count.
 * Used by Docker health checks and monitoring tools.
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'TradeFlow Engine',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    connectedClients: getConnectedClients(),
  });
});

// ── 404 Handler ──────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { message: `Route not found: ${req.method} ${req.originalUrl}` },
  });
});

// ── Global Error Handler ─────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
