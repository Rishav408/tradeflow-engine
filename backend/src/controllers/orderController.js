/**
 * orderController.js — HTTP request handlers for order operations
 * 
 * These are thin controllers that:
 *   1. Extract and validate request params/body
 *   2. Delegate to orderService for business logic
 *   3. Return appropriate HTTP responses
 * 
 * They do NOT emit socket events — the PostgreSQL trigger
 * handles real-time propagation automatically.
 */

const orderService = require('../services/orderService');
const logger = require('../utils/logger');

/**
 * GET /api/orders — Retrieve all orders
 * Returns orders sorted by updated_at DESC (latest first)
 */
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await orderService.getAllOrders();
    res.json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders/:id — Retrieve a single order
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        error: { message: `Order #${req.params.id} not found` },
      });
    }
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/orders — Create a new order
 * Returns 201 Created with the new order data
 */
const createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.body);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/orders/:id — Update an existing order
 * Supports partial updates (only send changed fields)
 */
const updateOrder = async (req, res, next) => {
  try {
    const order = await orderService.updateOrder(req.params.id, req.body);
    res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/orders/:id — Delete an order
 * Returns the deleted order data for confirmation
 */
const deleteOrder = async (req, res, next) => {
  try {
    const deleted = await orderService.deleteOrder(req.params.id);
    res.json({
      success: true,
      message: `Order #${req.params.id} deleted successfully`,
      data: deleted,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder,
};
