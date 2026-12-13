
const {
    body,
    validationResult
} = require("express-validator");

// ========================================
// PRICE VALIDATION
// ========================================

const isValidPrice = (value) => {
    return (
        typeof value === "number" &&
        Number.isFinite(value) &&
        value >= 0 &&
        value <= 100000000 &&
        Math.abs(
            value * 100 - Math.round(value * 100)
        ) < 0.00001
    );
};

// ========================================
// PRODUCT VALIDATION
// ========================================

const productValidation = (isUpdate = false) => {
    const field = (name) => {
        const validator = body(name);

        return isUpdate
            ? validator.optional()
            : validator;
    };

    const validators = [
        field("name")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 200 })
            .withMessage(
                "Product name must contain 2 to 200 characters"
            ),

        field("description")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 10, max: 5000 })
            .withMessage(
                "Description must contain 10 to 5000 characters"
            ),

        field("price")
            .custom(value => {
                if (!isValidPrice(value)) {
                    throw new Error(
                        "Enter a valid selling price with up to two decimal places"
                    );
                }

                return true;
            }),

        body("originalPrice")
            .optional()
            .custom(value => {
                if (!isValidPrice(value)) {
                    throw new Error(
                        "Enter a valid original price"
                    );
                }

                return true;
            }),

        field("category")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage("Enter a valid category"),

        field("brand")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 1, max: 100 })
            .withMessage("Enter a valid brand"),

        // Product images
        body("images")
            .optional()
            .isArray({ max: 5 })
            .withMessage(
                "A product can contain a maximum of 5 images"
            )
            .bail()
            .custom(images => {
                const publicIds = new Set();

                const cloudName =
                    process.env.CLOUDINARY_CLOUD_NAME;

                if (!cloudName && images.length > 0) {
                    throw new Error(
                        "Image storage is not configured"
                    );
                }

                for (const image of images) {
                    if (
                        !image ||
                        typeof image !== "object" ||
                        Array.isArray(image) ||
                        typeof image.url !== "string" ||
                        typeof image.publicId !== "string"
                    ) {
                        throw new Error(
                            "Invalid product image information"
                        );
                    }

                    const prefix =
                        `https://res.cloudinary.com/${cloudName}/image/upload/`;

                    if (!image.url.startsWith(prefix)) {
                        throw new Error(
                            "Images must be uploaded through AR STORE Cloudinary"
                        );
                    }

                    if (
                        !/^ar-store\/products\/[a-zA-Z0-9_-]+$/
                            .test(image.publicId)
                    ) {
                        throw new Error(
                            "Invalid product image public ID"
                        );
                    }

                    const imagePath = image.url
                        .slice(prefix.length)
                        .replace(/^v\d+\//, "")
                        .replace(/\.[a-zA-Z0-9]+$/, "");

                    if (imagePath !== image.publicId) {
                        throw new Error(
                            "Image URL and public ID do not match"
                        );
                    }

                    if (publicIds.has(image.publicId)) {
                        throw new Error(
                            "Duplicate product images are not allowed"
                        );
                    }

                    publicIds.add(image.publicId);
                }

                return true;
            }),

        // Product specifications
        body("specifications")
            .optional()
            .custom(value => {
                if (
                    !value ||
                    typeof value !== "object" ||
                    Array.isArray(value)
                ) {
                    throw new Error(
                        "Specifications must be an object"
                    );
                }

                const entries = Object.entries(value);

                if (entries.length > 30) {
                    throw new Error(
                        "Maximum 30 specifications are allowed"
                    );
                }

                const restrictedKeys = [
                    "__proto__",
                    "constructor",
                    "prototype"
                ];

                for (const [key, item] of entries) {
                    if (
                        !key.trim() ||
                        key.length > 100 ||
                        key.includes(".") ||
                        key.startsWith("$") ||
                        key.includes("\0") ||
                        restrictedKeys.includes(key)
                    ) {
                        throw new Error(
                            "Invalid specification name"
                        );
                    }

                    if (
                        typeof item !== "string" ||
                        !item.trim() ||
                        item.length > 500
                    ) {
                        throw new Error(
                            "Invalid specification value"
                        );
                    }
                }

                return true;
            })
    ];

    // Inventory fields are allowed during creation only
    if (!isUpdate) {
        validators.push(
            body("stock")
                .optional()
                .custom(value => {
                    if (
                        !Number.isSafeInteger(value) ||
                        value < 0
                    ) {
                        throw new Error(
                            "Stock must be a non-negative integer"
                        );
                    }

                    return true;
                }),

            body("isFeatured")
                .optional()
                .custom(value => {
                    if (typeof value !== "boolean") {
                        throw new Error(
                            "isFeatured must be a boolean"
                        );
                    }

                    return true;
                }),

            body("isActive")
                .optional()
                .custom(value => {
                    if (typeof value !== "boolean") {
                        throw new Error(
                            "isActive must be a boolean"
                        );
                    }

                    return true;
                })
        );
    } else {
        validators.push(
            body("stock")
                .not()
                .exists()
                .withMessage(
                    "Use the inventory endpoint to update stock"
                ),

            body("isActive")
                .not()
                .exists()
                .withMessage(
                    "Use the product status endpoint"
                ),

            body("isFeatured")
                .not()
                .exists()
                .withMessage(
                    "Use the featured status endpoint"
                )
        );
    }

    return validators;
};

// ========================================
// HANDLE PRODUCT VALIDATION ERRORS
// ========================================

const validateProduct = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Product validation failed",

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
    productValidation,
    validateProduct
};
