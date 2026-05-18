/**
 * auditRoutes.js — Express router for audit log endpoints
 */

const { Router } = require('express');
const auditService = require('../services/auditService');

const router = Router();

/**
 * GET /api/audit-logs — All audit log entries (latest first)
 */
router.get('/', async (req, res, next) => {
  try {
    const logs = await auditService.getAllAuditLogs();
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/audit-logs/:orderId — Audit history for a specific order
 * Traces the full lifecycle: INSERT → UPDATE(s) → DELETE
 */
router.get('/:orderId', async (req, res, next) => {
  try {
    const logs = await auditService.getAuditLogsByOrderId(req.params.orderId);
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
