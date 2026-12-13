
const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");

const User = require("../models/User");

// ========================================
// GENERATE SECURE JWT TOKEN
// ========================================

const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id.toString(),
            tokenVersion: user.tokenVersion ?? 0
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d",
            algorithm: "HS256"
        }
    );
};

// ========================================
// FORMAT SAFE USER RESPONSE
// ========================================

const formatUser = (user) => {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar || "",
        phone: user.phone || ""
    };
};

// ========================================
// HANDLE VALIDATION ERRORS
// ========================================

const handleValidation = (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        res.status(400).json({
            success: false,
            message: "Validation failed",

            errors: errors.array({
                onlyFirstError: true
            }).map(error => ({
                field: error.path,
                message: error.msg
            }))
        });

        return false;
    }

    return true;
};

// ========================================
// REGISTER NEW CUSTOMER
// ========================================

const register = async (req, res) => {
    try {
        if (!handleValidation(req, res)) {
            return;
        }

        const {
            name,
            email,
            password
        } = req.body || {};

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration information"
            });
        }

        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (
            normalizedName.length < 2 ||
            normalizedName.length > 100 ||
            !normalizedEmail ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid registration information"
            });
        }

        // Check existing account
        const existingUser = await User.exists({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        // Never accept role from request body
        const user = await User.create({
            name: normalizedName,
            email: normalizedEmail,
            password,
            role: "customer",
            tokenVersion: 0,
            isActive: true
        });

        const token = generateToken(user);

        res.set("Cache-Control", "no-store");

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            token,
            user: formatUser(user)
        });

    } catch (error) {
        // Handle concurrent duplicate registrations
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid registration information"
            });
        }

        console.error(
            "Registration error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to create account"
        });
    }
};

// ========================================
// LOGIN CUSTOMER OR ADMIN
// ========================================

const login = async (req, res) => {
    try {
        if (!handleValidation(req, res)) {
            return;
        }

        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid login information"
            });
        }

        const normalizedEmail =
            email.trim().toLowerCase();

        // Explicitly retrieve protected fields
        const user = await User.findOne({
            email: normalizedEmail
        }).select("+password +tokenVersion");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isPasswordCorrect =
            await user.matchPassword(password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Block deactivated accounts
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message:
                    "Your account has been deactivated. Please contact support."
            });
        }

        const token = generateToken(user);

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: formatUser(user)
        });

    } catch (error) {
        console.error(
            "Login error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to login"
        });
    }
};

module.exports = {
    register,
    login
};
