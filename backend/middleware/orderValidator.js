
const {
    body,
    param,
    validationResult
} = require("express-validator");

// Validate checkout details
const createOrderValidation = [
    body("shippingAddress")
        .isObject()
        .withMessage("Shipping address is required"),

    body("shippingAddress.fullName")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Enter a valid full name"),

    body("shippingAddress.phone")
        .isString()
        .bail()
        .trim()
        .matches(/^[6-9]\d{9}$/)
        .withMessage("Enter a valid 10-digit Indian mobile number"),

    body("shippingAddress.address")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 5, max: 300 })
        .withMessage("Enter a valid delivery address"),

    body("shippingAddress.landmark")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 150 })
        .withMessage("Landmark cannot exceed 150 characters"),

    body("shippingAddress.city")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Enter a valid city"),

    body("shippingAddress.state")
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Enter a valid state"),

    body("shippingAddress.postalCode")
        .isString()
        .bail()
        .trim()
        .matches(/^[1-9]\d{5}$/)
        .withMessage("Enter a valid 6-digit Indian PIN code"),

    body("shippingAddress.country")
        .optional()
        .equals("India")
        .withMessage("Currently we only deliver within India"),

    body("paymentMethod")
        .optional()
        .isIn(["COD", "DEMO_ONLINE"])
        .withMessage("Invalid payment method")
];

// Validate order ID
const orderIdValidation = [
    param("id")
        .isMongoId()
        .withMessage("Invalid order ID")
];

// Validate customer order cancellation
const cancelOrderValidation = [
    ...orderIdValidation,

    body("reason")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Cancellation reason cannot exceed 500 characters")
];

// Validate admin order status update
const updateOrderStatusValidation = [
    ...orderIdValidation,

    body("orderStatus")
        .isString()
        .bail()
        .isIn([
            "Pending",
            "Confirmed",
            "Processing",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled"
        ])
        .withMessage("Invalid order status"),

    body("trackingNumber")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 100 })
        .withMessage("Invalid tracking number"),

    body("cancellationReason")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Invalid cancellation reason")
];

// Validate admin payment status update
const updatePaymentStatusValidation = [
    ...orderIdValidation,

    body("paymentStatus")
        .isString()
        .bail()
        .isIn(["Paid", "Failed"])
        .withMessage("Invalid payment status")
];

// Handle validation errors
const validateOrder = (req, res, next) => {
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
    createOrderValidation,
    orderIdValidation,
    cancelOrderValidation,
    updateOrderStatusValidation,
    updatePaymentStatusValidation,
    validateOrder
};
