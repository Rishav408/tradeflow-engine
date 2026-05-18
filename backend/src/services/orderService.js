/**
 * orderService.js — Business logic layer for order operations
 * 
 * Encapsulates all database interactions for the orders table.
 * Controllers delegate to this service — keeping HTTP concerns
 * separated from business logic (Separation of Concerns).
 * 
 * IMPORTANT: We do NOT emit socket events here. The PostgreSQL
 * trigger handles that automatically via LISTEN/NOTIFY. This is
 * the key architectural decision — DB is the source of truth.
 */

const pool = require('../config/db');
const logger = require('../utils/logger');

/**
 * Retrieves all orders, sorted by most recently updated first.
 * In a real trading system, this would support pagination, filtering
 * by symbol/status, and date range queries.
 * @returns {Promise<Array>} Array of order objects
 */
const getAllOrders = async () => {
  const result = await pool.query(
    'SELECT * FROM orders ORDER BY updated_at DESC'
  );
  return result.rows;
};

/**
 * Retrieves a single order by its ID.
 * @param {number} id - The order ID
 * @returns {Promise<Object|null>} Order object or null if not found
 */
const getOrderById = async (id) => {
  const result = await pool.query(
    'SELECT * FROM orders WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Creates a new order with input validation.
 * The PostgreSQL trigger will automatically:
 *   1. Write an audit log entry (INSERT operation)
 *   2. Fire pg_notify() to broadcast to all connected clients
 * 
 * @param {Object} orderData - { customer_name, symbol, product_name, quantity, price, status }
 * @returns {Promise<Object>} The newly created order
 */
const createOrder = async ({ customer_name, symbol, product_name, quantity, price, status }) => {
  // Input validation — fail fast with clear error messages
  if (!customer_name || !symbol) {
    const err = new Error('customer_name and symbol are required fields');
    err.statusCode = 400;
    throw err;
  }

  if (quantity && quantity < 1) {
    const err = new Error('quantity must be at least 1');
    err.statusCode = 400;
    throw err;
  }

  const result = await pool.query(
    `INSERT INTO orders (customer_name, symbol, product_name, quantity, price, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      customer_name,
      symbol.toUpperCase(),
      product_name || `${symbol.toUpperCase()} shares`,
      quantity || 1,
      price || 0,
      status || 'pending',
    ]
  );

  logger.info(`Order created: #${result.rows[0].id} — ${symbol} for ${customer_name}`);
  return result.rows[0];
};

/**
 * Updates an existing order.
 * Only provided fields are updated (partial update support).
 * The trigger fires on UPDATE, broadcasting changes in real-time.
 * 
 * @param {number} id - The order ID to update
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} The updated order
 */
const updateOrder = async (id, updates) => {
  // Verify the order exists before attempting update
  const existing = await getOrderById(id);
  if (!existing) {
    const err = new Error(`Order #${id} not found`);
    err.statusCode = 404;
    throw err;
  }

  // Build update fields dynamically — only update what's provided
  const fields = [];
  const values = [];
  let paramIndex = 1;

  const allowedFields = ['customer_name', 'symbol', 'product_name', 'quantity', 'price', 'status'];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      fields.push(`${field} = $${paramIndex}`);
      values.push(field === 'symbol' ? updates[field].toUpperCase() : updates[field]);
      paramIndex++;
    }
  }

  if (fields.length === 0) {
    const err = new Error('No valid fields to update');
    err.statusCode = 400;
    throw err;
  }

  // Always update the updated_at timestamp
  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE orders SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
    values
  );

  logger.info(`Order updated: #${id} — ${JSON.stringify(updates)}`);
  return result.rows[0];
};

/**
 * Deletes an order by ID.
 * The trigger fires on DELETE, broadcasting removal to all clients.
 * 
 * @param {number} id - The order ID to delete
 * @returns {Promise<Object>} The deleted order data
 */
const deleteOrder = async (id) => {
  const existing = await getOrderById(id);
  if (!existing) {
    const err = new Error(`Order #${id} not found`);
    err.statusCode = 404;
    throw err;
  }

  await pool.query('DELETE FROM orders WHERE id = $1', [id]);
  logger.info(`Order deleted: #${id}`);
  return existing;
};

module.exports = {
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrder,
  deleteOrder,
};
