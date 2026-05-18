/**
 * server.js — HTTP server entry point
 * 
 * Orchestrates the startup sequence:
 *   1. Load environment variables
 *   2. Create HTTP server from Express app
 *   3. Initialize Socket.IO (WebSocket layer)
 *   4. Start PostgreSQL LISTEN/NOTIFY listener
 *   5. Initialize database tables and triggers
 *   6. Start listening for connections
 * 
 * This file is the glue that connects all the layers:
 *   Express (HTTP) + Socket.IO (WebSocket) + PostgreSQL (LISTEN/NOTIFY)
 */

require('dotenv').config();

const http = require('http');
const app = require('./app');
const { initSocket } = require('./sockets/socketHandler');
const { startListener } = require('./listeners/postgresListener');
const pool = require('./config/db');
const logger = require('./utils/logger');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 4000;

// Create HTTP server from Express app
const server = http.createServer(app);

// Initialize Socket.IO on top of the HTTP server
initSocket(server);

/**
 * Initialize the database schema and triggers.
 * Reads and executes the SQL file that creates tables, triggers,
 * and seed data. This ensures the DB is ready on first startup.
 */
const initDatabase = async () => {
  try {
    const sqlPath = path.join(__dirname, 'triggers', 'orderTriggers.sql');
    const sql = fs.readFileSync(sqlPath, 'utf-8');
    await pool.query(sql);
    logger.info('Database tables, triggers, and seed data initialized');
  } catch (err) {
    // If tables already exist, the IF NOT EXISTS clauses handle it gracefully
    if (err.code === '23505') {
      // Unique violation — seed data already exists, which is fine
      logger.info('Database already initialized (seed data exists)');
    } else {
      logger.error('Database initialization error:', err.message);
      logger.warn('Make sure PostgreSQL is running and the database exists');
    }
  }
};

/**
 * STARTUP SEQUENCE
 * Order matters:
 *   1. Database init (create tables/triggers if needed)
 *   2. Start the LISTEN/NOTIFY listener (depends on tables existing)
 *   3. Start HTTP server (depends on Socket.IO being ready)
 */
const startServer = async () => {
  // Step 1: Initialize database
  await initDatabase();

  // Step 2: Start PostgreSQL event listener
  // Small delay to ensure tables and triggers are created first
  setTimeout(async () => {
    await startListener();
  }, 1000);

  // Step 3: Start the HTTP + WebSocket server
  server.listen(PORT, () => {
    logger.info('═══════════════════════════════════════════════════');
    logger.info('  🔷 TradeFlow Engine — Server Started');
    logger.info(`  📡 HTTP Server:    http://localhost:${PORT}`);
    logger.info(`  🔌 Socket.IO:     ws://localhost:${PORT}`);
    logger.info(`  🏥 Health Check:   http://localhost:${PORT}/health`);
    logger.info(`  📊 API Base:       http://localhost:${PORT}/api`);
    logger.info('═══════════════════════════════════════════════════');
  });
};

// ── Graceful Shutdown ────────────────────────────────────────────────
// Handle SIGINT (Ctrl+C) and SIGTERM (Docker stop) gracefully
const gracefulShutdown = async (signal) => {
  logger.warn(`Received ${signal}. Shutting down gracefully...`);

  server.close(() => {
    logger.info('HTTP server closed');
  });

  try {
    await pool.end();
    logger.info('PostgreSQL pool drained');
  } catch (err) {
    logger.error('Error draining pool:', err.message);
  }

  process.exit(0);
};

process.on('SIGINT',  () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Start the server
startServer();
