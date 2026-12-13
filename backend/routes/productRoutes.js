
const express = require("express");

const {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
} = require("../controllers/productController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

const {
    productValidation,
    validateProduct
} = require("../middleware/productValidator");

const router = express.Router();

// Public routes
router.get("/", getProducts);
router.get("/:id", getProductById);

// Create product - Admin only
router.post(
    "/",
    protect,
    admin,
    productValidation(),
    validateProduct,
    createProduct
);

// Update product - Admin only
router.put(
    "/:id",
    protect,
    admin,
    productValidation(true),
    validateProduct,
    updateProduct
);

// Delete product - Admin only
router.delete(
    "/:id",
    protect,
    admin,
    deleteProduct
);

module.exports = router;
