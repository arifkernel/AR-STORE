
const express = require("express");

const {
    getWishlist,
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    moveToCart
} = require("../controllers/wishlistController");

const {
    protect
} = require("../middleware/authMiddleware");

const {
    addToWishlistValidation,
    removeWishlistValidation,
    moveToCartValidation,
    validateWishlist
} = require("../middleware/wishlistValidator");

const router = express.Router();

// Protect all wishlist routes
router.use(protect);

// Get customer's wishlist
router.get(
    "/",
    getWishlist
);

// Add product to wishlist
router.post(
    "/",
    addToWishlistValidation,
    validateWishlist,
    addToWishlist
);

// Move wishlist product to cart
router.post(
    "/:productId/move-to-cart",
    moveToCartValidation,
    validateWishlist,
    moveToCart
);

// Remove product from wishlist
router.delete(
    "/:productId",
    removeWishlistValidation,
    validateWishlist,
    removeFromWishlist
);

// Clear entire wishlist
router.delete(
    "/",
    clearWishlist
);

module.exports = router;
