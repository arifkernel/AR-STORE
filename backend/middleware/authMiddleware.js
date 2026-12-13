
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const User = require("../models/User");

// ========================================
// PROTECT AUTHENTICATED ROUTES
// ========================================

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Validate authorization header
        if (
            typeof authHeader !== "string" ||
            !/^Bearer\s+\S+$/i.test(authHeader)
        ) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please login."
            });
        }

        const token = authHeader.split(/\s+/)[1];

        // Verify JWT signature and expiration
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        // Validate token payload
        if (
            !decoded ||
            typeof decoded !== "object" ||
            typeof decoded.id !== "string" ||
            !mongoose.isValidObjectId(decoded.id) ||
            !Number.isSafeInteger(decoded.tokenVersion) ||
            decoded.tokenVersion < 0 ||
            !Number.isSafeInteger(decoded.exp)
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid session. Please login again."
            });
        }

        // Retrieve user and current token version
        const user = await User.findById(
            decoded.id
        ).select("+tokenVersion");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account no longer exists"
            });
        }

        // Block deactivated accounts
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: "Your account has been deactivated"
            });
        }

        // Support existing accounts
        const currentTokenVersion =
            user.tokenVersion ?? 0;

        // Reject invalidated sessions
        if (
            decoded.tokenVersion !== currentTokenVersion
        ) {
            return res.status(401).json({
                success: false,
                message:
                    "Your session has expired. Please login again."
            });
        }

        // Attach authenticated user to request
        req.user = user;

        // Prevent caching of authenticated responses
        res.set("Cache-Control", "no-store");

        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please login again."
            });
        }

        if (
            error.name === "JsonWebTokenError" ||
            error.name === "NotBeforeError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
        }

        console.error(
            "Authentication middleware error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Authentication failed"
        });
    }
};

module.exports = {
    protect
};
