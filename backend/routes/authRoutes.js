
const express = require("express");
const { body } = require("express-validator");

const {
    register,
    login
} = require("../controllers/authController");

const router = express.Router();

// ========================================
// REGISTER CUSTOMER
// ========================================

router.post(
    "/register",
    [
        body("name")
            .isString()
            .bail()
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage(
                "Name must contain between 2 and 100 characters"
            ),

        body("email")
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address"),

        body("password")
            .isString()
            .bail()
            .isLength({ min: 8 })
            .withMessage(
                "Password must contain at least 8 characters"
            )
            .bail()
            .custom(value => {
                if (Buffer.byteLength(value, "utf8") > 72) {
                    throw new Error(
                        "Password must not exceed 72 bytes"
                    );
                }

                return true;
            })
    ],
    register
);

// ========================================
// LOGIN CUSTOMER OR ADMIN
// ========================================

router.post(
    "/login",
    [
        body("email")
            .isString()
            .bail()
            .trim()
            .isEmail()
            .withMessage("Enter a valid email address"),

        body("password")
            .isString()
            .bail()
            .notEmpty()
            .withMessage("Password is required")
            .bail()
            .custom(value => {
                if (Buffer.byteLength(value, "utf8") > 72) {
                    throw new Error(
                        "Password must not exceed 72 bytes"
                    );
                }

                return true;
            })
    ],
    login
);

module.exports = router;
