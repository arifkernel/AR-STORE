
const {
    body,
    param,
    validationResult
} = require("express-validator");

const multer = require("multer");

// ========================================
// PROFILE UPDATE VALIDATION
// ========================================

const updateProfileValidation = [
    body("name")
        .optional()
        .isString()
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage(
            "Name must contain between 2 and 100 characters"
        ),

    body("phone")
        .optional()
        .isString()
        .bail()
        .trim()
        .custom(value => {
            if (
                value !== "" &&
                !/^[6-9]\d{9}$/.test(value)
            ) {
                throw new Error(
                    "Enter a valid Indian mobile number"
                );
            }

            return true;
        })
];

// ========================================
// PASSWORD CHANGE VALIDATION
// ========================================

const changePasswordValidation = [
    body("currentPassword")
        .isString()
        .bail()
        .notEmpty()
        .withMessage("Current password is required")
        .custom(value => {
            if (Buffer.byteLength(value, "utf8") > 72) {
                throw new Error(
                    "Password must not exceed 72 bytes"
                );
            }

            return true;
        }),

    body("newPassword")
        .isString()
        .bail()
        .isLength({ min: 8 })
        .withMessage(
            "New password must contain at least 8 characters"
        )
        .bail()
        .custom(value => {
            if (Buffer.byteLength(value, "utf8") > 72) {
                throw new Error(
                    "Password must not exceed 72 bytes"
                );
            }

            return true;
        }),

    body("confirmPassword")
        .isString()
        .bail()
        .notEmpty()
        .withMessage("Please confirm your new password")
        .bail()
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error(
                    "New passwords do not match"
                );
            }

            return true;
        })
];

// ========================================
// ADDRESS VALIDATION
// ========================================

const addressValidation = (isUpdate = false) => {
    const field = (name) => {
        const validator = body(name);

        return isUpdate
            ? validator.optional()
            : validator;
    };

    const validators = [
        body("label")
            .optional()
            .isString()
            .bail()
            .trim()
            .isIn(["Home", "Work", "Other"])
            .withMessage("Invalid address label"),

        field("fullName")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage("Enter a valid full name"),

        field("phone")
            .isString()
            .bail()
            .trim()
            .matches(/^[6-9]\d{9}$/)
            .withMessage(
                "Enter a valid 10-digit mobile number"
            ),

        field("address")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 5, max: 300 })
            .withMessage(
                "Address must contain between 5 and 300 characters"
            ),

        body("landmark")
            .optional()
            .isString()
            .bail()
            .trim()
            .isLength({ max: 150 })
            .withMessage(
                "Landmark must not exceed 150 characters"
            ),

        field("city")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage("Enter a valid city"),

        field("state")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage("Enter a valid state"),

        field("postalCode")
            .isString()
            .bail()
            .trim()
            .matches(/^[1-9]\d{5}$/)
            .withMessage("Enter a valid 6-digit PIN code"),

        body("country")
            .optional()
            .isString()
            .bail()
            .trim()
            .equals("India")
            .withMessage(
                "Delivery is currently available only in India"
            )
    ];

    if (!isUpdate) {
        validators.push(
            body("isDefault")
                .optional()
                .custom(value => {
                    if (typeof value !== "boolean") {
                        throw new Error(
                            "isDefault must be a boolean"
                        );
                    }

                    return true;
                })
        );
    }

    return validators;
};

// ========================================
// ADDRESS ID VALIDATION
// ========================================

const addressIdValidation = [
    param("id")
        .isMongoId()
        .withMessage("Invalid address ID")
];

// ========================================
// PROFILE PICTURE UPLOAD MIDDLEWARE
// ========================================

const avatarStorage = multer.memoryStorage();

const avatarUpload = multer({
    storage: avatarStorage,

    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 2
    },

    fileFilter: (req, file, callback) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.mimetype)) {
            return callback(
                new Error("Unsupported avatar image format")
            );
        }

        callback(null, true);
    }
});

// Handle avatar upload errors
const validateAvatarUpload = (req, res, next) => {
    avatarUpload.single("avatar")(req, res, error => {
        if (error) {
            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(400).json({
                    success: false,
                    message:
                        "Profile picture must not exceed 2 MB"
                });
            }

            if (
                error instanceof multer.MulterError ||
                error.message ===
                    "Unsupported avatar image format"
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Upload one valid JPG, PNG or WEBP image using the avatar field"
                });
            }

            return next(error);
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile picture"
            });
        }

        next();
    });
};

// ========================================
// HANDLE VALIDATION ERRORS
// ========================================

const validateProfile = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Profile validation failed",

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
    updateProfileValidation,
    changePasswordValidation,
    addressValidation,
    addressIdValidation,
    validateAvatarUpload,
    validateProfile
};
