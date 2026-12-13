
const express = require("express");

const {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart
} = require("../controllers/cartController");

const {
    addToCartValidation,
    updateCartValidation,
    removeCartValidation,
    validateCart
} = require("../middleware/cartValidator");

const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Protect all cart routes
router.use(protect);

// Get user's cart
router.get("/", getCart);

// Add product to cart
router.post(
    "/",
    addToCartValidation,
    validateCart,
    addToCart
);

// Update product quantity
router.put(
    "/:productId",
    updateCartValidation,
    validateCart,
    updateCartItem
);

// Remove product from cart
router.delete(
    "/:productId",
    removeCartValidation,
    validateCart,
    removeFromCart
);

// Clear entire cart
router.delete("/", clearCart);

module.exports = router;
