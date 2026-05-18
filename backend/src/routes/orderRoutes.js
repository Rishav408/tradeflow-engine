/**
 * orderRoutes.js — Express router for order CRUD endpoints
 */

const { Router } = require('express');
const orderController = require('../controllers/orderController');

const router = Router();

// GET /api/orders — List all orders (latest first)
router.get('/',     orderController.getAllOrders);

// GET /api/orders/:id — Get single order by ID
router.get('/:id',  orderController.getOrderById);

// POST /api/orders — Create a new order
router.post('/',    orderController.createOrder);

// PUT /api/orders/:id — Update an existing order
router.put('/:id',  orderController.updateOrder);

// DELETE /api/orders/:id — Delete an order
router.delete('/:id', orderController.deleteOrder);

module.exports = router;
