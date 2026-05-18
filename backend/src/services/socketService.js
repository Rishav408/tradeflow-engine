/**
 * socketService.js — Socket.IO singleton accessor
 * 
 * This module provides a centralized way to access the Socket.IO
 * instance from anywhere in the backend (especially postgresListener.js)
 * without creating circular import dependencies.
 * 
 * Pattern:
 *   1. socketHandler.js calls setIO() during server initialization
 *   2. postgresListener.js calls getIO() to broadcast DB notifications
 *   3. No circular dependency between socket setup and DB listener
 */

let io = null;

/**
 * Stores the Socket.IO server instance for global access.
 * Called once during server startup in socketHandler.js.
 * @param {import('socket.io').Server} ioInstance 
 */
const setIO = (ioInstance) => {
  io = ioInstance;
};

/**
 * Retrieves the Socket.IO server instance.
 * Throws if called before setIO() — fail-fast to catch init errors.
 * @returns {import('socket.io').Server}
 */
const getIO = () => {
  if (!io) {
    throw new Error(
      'Socket.IO not initialized. Call setIO() in socketHandler.js before getIO().'
    );
  }
  return io;
};

module.exports = { setIO, getIO };
