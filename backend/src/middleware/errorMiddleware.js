/**
 * errorMiddleware.js — Global Express error handler
 * 
 * Catches all unhandled errors from route handlers and middleware.
 * Returns a consistent JSON error response with appropriate HTTP status.
 * 
 * In a production trading system, this would also:
 *   - Log to an external monitoring service (Datadog, Sentry)
 *   - Emit error metrics for alerting
 *   - Sanitize error messages to prevent info leakage
 */

const logger = require('../utils/logger');

/**
 * Express error-handling middleware (must have 4 params).
 * @param {Error} err - The error thrown or passed via next(err)
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const errorHandler = (err, req, res, next) => {
  // Log the full error for debugging (never exposed to client)
  logger.error(`[${req.method}] ${req.originalUrl} — ${err.message}`);
  if (err.stack) {
    logger.debug(err.stack);
  }

  // Determine the appropriate HTTP status code
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    success: false,
    error: {
      message: statusCode === 500
        ? 'Internal server error'  // Never leak internal details in 500s
        : err.message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
};

module.exports = errorHandler;
