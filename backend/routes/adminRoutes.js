
const express = require("express");

const router = express.Router();

// ========================================
// AUTHENTICATION & SECURITY MIDDLEWARE
// ========================================

const {
    protect
} = require("../middleware/authMiddleware");

const {
    admin
} = require("../middleware/adminMiddleware");

const {
    adminLimiter
} = require("../middleware/rateLimitMiddleware");

// ========================================
// DASHBOARD CONTROLLER
// ========================================

const {
    getDashboardStats
} = require("../controllers/adminController");

// ========================================
// ANALYTICS CONTROLLERS
// ========================================

const {
    getSalesAnalytics
} = require("../controllers/analyticsController");

const {
    getProductAnalytics
} = require("../controllers/productAnalyticsController");

// ========================================
// CUSTOMER MANAGEMENT CONTROLLER
// ========================================

const {
    getAllCustomers,
    getCustomerById,
    updateCustomerStatus,
    getCustomerOrders
} = require("../controllers/customerController");

// ========================================
// PRODUCT MANAGEMENT CONTROLLER
// ========================================

const {
    getAdminProducts,
    getAdminProductById,
    updateProductStock,
    updateProductStatus,
    updateFeaturedStatus,
    getInventorySummary
} = require("../controllers/adminProductController");

// ========================================
// PROTECT ALL ADMIN ROUTES
// ========================================

router.use(protect);

router.use(admin);

router.use(adminLimiter);

// ========================================
// ADMIN DASHBOARD
// ========================================

router.get(
    "/dashboard",
    getDashboardStats
);

// ========================================
// ANALYTICS ROUTES
// ========================================

router.get(
    "/analytics/sales",
    getSalesAnalytics
);

router.get(
    "/analytics/products",
    getProductAnalytics
);

// ========================================
// CUSTOMER MANAGEMENT ROUTES
// ========================================

router.get(
    "/customers",
    getAllCustomers
);

router.get(
    "/customers/:id",
    getCustomerById
);

router.get(
    "/customers/:id/orders",
    getCustomerOrders
);

router.patch(
    "/customers/:id/status",
    updateCustomerStatus
);

// ========================================
// PRODUCT MANAGEMENT ROUTES
// ========================================

router.get(
    "/products",
    getAdminProducts
);

router.get(
    "/products/inventory",
    getInventorySummary
);

router.get(
    "/products/:id",
    getAdminProductById
);

router.patch(
    "/products/:id/stock",
    updateProductStock
);

router.patch(
    "/products/:id/status",
    updateProductStatus
);

router.patch(
    "/products/:id/featured",
    updateFeaturedStatus
);

// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;
