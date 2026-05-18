/**
 * db.js — PostgreSQL connection pool configuration
 * 
 * Uses a singleton pg.Pool instance shared across the application.
 * The pool manages connection lifecycle (creation, reuse, eviction)
 * automatically, which is critical for high-throughput order systems.
 * 
 * NOTE: The LISTEN/NOTIFY listener uses a separate dedicated Client
 * (not from this pool) because pools recycle connections, which would
 * kill the persistent LISTEN state. See postgresListener.js for details.
 */

const { Pool } = require('pg');
const logger = require('../utils/logger');

// Pool configuration from environment variables — never hardcoded
const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT, 10) || 5432,
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME     || 'tradeflow',
  max: 10,                         // Max connections in the pool
  idleTimeoutMillis: 30000,        // Close idle connections after 30s
  connectionTimeoutMillis: 5000,   // Fail fast if DB is unreachable
});

// Log successful first connection to confirm DB is reachable
pool.on('connect', () => {
  logger.info('PostgreSQL pool — new client connected');
});

pool.on('error', (err) => {
  logger.error('PostgreSQL pool — unexpected error on idle client', err.message);
});

module.exports = pool;
