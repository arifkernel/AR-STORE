
const express = require("express");

// Customer order controller
const {
    createOrder,
    getMyOrders,
    getOrderById,
    cancelOrder
} = require("../controllers/orderController");

// Admin order controller
const {
    getAllOrders,
    updateOrderStatus,
    updatePaymentStatus
} = require("../controllers/adminOrderController");

// Authentication and authorization
const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

// Rate limiting
const {
    checkoutLimiter
} = require("../middleware/rateLimitMiddleware");

// Order validation
const {
    createOrderValidation,
    orderIdValidation,
    cancelOrderValidation,
    updateOrderStatusValidation,
    updatePaymentStatusValidation,
    validateOrder
} = require("../middleware/orderValidator");

const router = express.Router();

// Protect all order routes
router.use(protect);

// ==============================
// CUSTOMER ROUTES
// ==============================

// Place a new order
router.post(
    "/",
    checkoutLimiter,
    createOrderValidation,
    validateOrder,
    createOrder
);

// Get customer's order history
router.get("/my-orders", getMyOrders);

// ==============================
// ADMIN ROUTES
// ==============================

// Get all customer orders
router.get(
    "/admin/all",
    admin,
    getAllOrders
);

// Update order delivery status
router.put(
    "/admin/:id/status",
    admin,
    updateOrderStatusValidation,
    validateOrder,
    updateOrderStatus
);

// Update payment status
router.put(
    "/admin/:id/payment",
    admin,
    updatePaymentStatusValidation,
    validateOrder,
    updatePaymentStatus
);

// ==============================
// INDIVIDUAL ORDER ROUTES
// ==============================

// Get individual order details
router.get(
    "/:id",
    orderIdValidation,
    validateOrder,
    getOrderById
);

// Cancel customer's order
router.put(
    "/:id/cancel",
    cancelOrderValidation,
    validateOrder,
    cancelOrder
);

module.exports = router;
