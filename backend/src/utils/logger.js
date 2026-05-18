/**
 * logger.js — Lightweight colored console logger with timestamps
 * 
 * Provides structured, timestamped logging without heavy dependencies
 * like Winston. Designed for lean fintech backend services where
 * log readability matters but overhead doesn't.
 */

// ANSI color codes for terminal output
const COLORS = {
  reset:   '\x1b[0m',
  red:     '\x1b[31m',
  green:   '\x1b[32m',
  yellow:  '\x1b[33m',
  blue:    '\x1b[34m',
  magenta: '\x1b[35m',
  cyan:    '\x1b[36m',
  gray:    '\x1b[90m',
};

/**
 * Generates an ISO timestamp for the current moment.
 * Used as prefix for all log entries to enable traceability.
 */
const getTimestamp = () => {
  return new Date().toISOString();
};

/**
 * Formats a log message with timestamp and severity level.
 * @param {string} level - Log level (INFO, WARN, ERROR, DEBUG)
 * @param {string} color - ANSI color code for the level
 * @param {string} message - The log message
 * @param {any[]} args - Additional arguments to log
 */
const formatLog = (level, color, message, ...args) => {
  const timestamp = `${COLORS.gray}[${getTimestamp()}]${COLORS.reset}`;
  const levelTag = `${color}[${level}]${COLORS.reset}`;
  console.log(`${timestamp} ${levelTag} ${message}`, ...args);
};

const logger = {
  info: (message, ...args) => {
    formatLog('INFO', COLORS.green, message, ...args);
  },

  warn: (message, ...args) => {
    formatLog('WARN', COLORS.yellow, message, ...args);
  },

  error: (message, ...args) => {
    formatLog('ERROR', COLORS.red, message, ...args);
  },

  debug: (message, ...args) => {
    formatLog('DEBUG', COLORS.cyan, message, ...args);
  },

  /**
   * Special log for Socket.IO events — visually distinct
   * to separate WebSocket traffic from HTTP traffic in logs.
   */
  socket: (message, ...args) => {
    formatLog('SOCKET', COLORS.magenta, message, ...args);
  },

  /**
   * Special log for PostgreSQL LISTEN/NOTIFY events.
   * These are the core event-driven events that power the system.
   */
  notify: (message, ...args) => {
    formatLog('PG_NOTIFY', COLORS.blue, message, ...args);
  },
};

module.exports = logger;
