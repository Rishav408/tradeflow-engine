/**
 * auditService.js — Audit log query service
 * 
 * Provides read access to the audit_logs table.
 * The audit logs themselves are WRITTEN by the PostgreSQL trigger
 * (not by application code) — ensuring every DB change is captured,
 * even those made outside the API (direct SQL, admin tools, etc.).
 * 
 * This aligns with SEBI compliance requirements where audit trails
 * must be immutable and capture all data mutations.
 */

const pool = require('../config/db');

/**
 * Retrieves all audit log entries, newest first.
 * @returns {Promise<Array>} Array of audit log entries
 */
const getAllAuditLogs = async () => {
  const result = await pool.query(
    'SELECT * FROM audit_logs ORDER BY changed_at DESC LIMIT 200'
  );
  return result.rows;
};

/**
 * Retrieves the complete audit history for a specific order.
 * Useful for tracing the full lifecycle of an order:
 * INSERT → UPDATE (validated) → UPDATE (executed)
 * 
 * @param {number} orderId - The order ID to get audit history for
 * @returns {Promise<Array>} Array of audit entries for this order
 */
const getAuditLogsByOrderId = async (orderId) => {
  const result = await pool.query(
    'SELECT * FROM audit_logs WHERE order_id = $1 ORDER BY changed_at DESC',
    [orderId]
  );
  return result.rows;
};

module.exports = {
  getAllAuditLogs,
  getAuditLogsByOrderId,
};
