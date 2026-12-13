
const express = require("express");

const router = express.Router();

// ========================================
// IMPORT CONTROLLERS
// ========================================

const {
    getAdminReviews,
    getProductReviews,
    getMyReview,
    createReview,
    updateReview,
    deleteReview,
    moderateReview
} = require("../controllers/reviewController");

// ========================================
// IMPORT MIDDLEWARE
// ========================================

const {
    protect
} = require("../middleware/authMiddleware");

// ========================================
// PUBLIC ROUTES
// ========================================

// Get all visible reviews for a product
router.get(
    "/product/:productId",
    getProductReviews
);

// ========================================
// CUSTOMER ROUTES
// ========================================

// Check review eligibility and existing review
router.get(
    "/product/:productId/me",
    protect,
    getMyReview
);

// Submit a new review
router.post(
    "/product/:productId",
    protect,
    createReview
);

// Update own review
router.put(
    "/:reviewId",
    protect,
    updateReview
);

// Delete own review
router.delete(
    "/:reviewId",
    protect,
    deleteReview
);

// ========================================
// ADMIN ROUTES
// ========================================

// Get all reviews, including hidden reviews
router.get(
    "/admin/all",
    protect,
    getAdminReviews
);

// Hide or restore a review
router.patch(
    "/admin/:reviewId/visibility",
    protect,
    moderateReview
);

// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;
