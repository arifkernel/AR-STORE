
const {
    body,
    param,
    validationResult
} = require("express-validator");

// Validate add to cart request
const addToCartValidation = [
    body("productId")
        .isMongoId()
        .withMessage("Invalid product ID"),

    body("quantity")
        .optional()
        .isInt({ min: 1, max: 99 })
        .withMessage("Quantity must be between 1 and 99")
        .toInt()
];

// Validate update cart request
const updateCartValidation = [
    param("productId")
        .isMongoId()
        .withMessage("Invalid product ID"),

    body("quantity")
        .isInt({ min: 1, max: 99 })
        .withMessage("Quantity must be between 1 and 99")
        .toInt()
];

// Validate remove from cart request
const removeCartValidation = [
    param("productId")
        .isMongoId()
        .withMessage("Invalid product ID")
];

// Handle validation errors
const validateCart = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(({ path, msg }) => ({
                field: path,
                message: msg
            }))
        });
    }

    next();
};

module.exports = {
    addToCartValidation,
    updateCartValidation,
    removeCartValidation,
    validateCart
};
