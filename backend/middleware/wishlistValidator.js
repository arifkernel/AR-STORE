
const {
    body,
    param,
    validationResult
} = require("express-validator");

// Validate adding a product to wishlist
const addToWishlistValidation = [
    body("productId")
        .isString()
        .withMessage("Product ID must be a string")
        .bail()
        .isMongoId()
        .withMessage("Invalid product ID")
];

// Validate removing a product from wishlist
const removeWishlistValidation = [
    param("productId")
        .isMongoId()
        .withMessage("Invalid product ID")
];

// Validate moving a product to shopping cart
const moveToCartValidation = [
    param("productId")
        .isMongoId()
        .withMessage("Invalid product ID"),

    body("quantity")
        .optional()
        .custom(value => {
            if (
                !Number.isInteger(value) ||
                value < 1 ||
                value > 99
            ) {
                throw new Error(
                    "Quantity must be a whole number between 1 and 99"
                );
            }

            return true;
        })
];

// Handle validation errors
const validateWishlist = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Wishlist validation failed",

            errors: errors.array({
                onlyFirstError: true
            }).map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};

module.exports = {
    addToWishlistValidation,
    removeWishlistValidation,
    moveToCartValidation,
    validateWishlist
};
