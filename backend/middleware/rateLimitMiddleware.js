
const {
    rateLimit,
    ipKeyGenerator
} = require("express-rate-limit");

// ========================================
// ENVIRONMENT CONFIGURATION
// ========================================

const isProduction =
    process.env.NODE_ENV === "production";

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// ========================================
// RATE LIMIT RESPONSE
// ========================================

const rateLimitHandler = (message) => {
    return (req, res) => {
        res.setHeader("Cache-Control", "no-store");

        return res.status(429).json({
            success: false,
            code: "RATE_LIMIT_EXCEEDED",
            message
        });
    };
};

// ========================================
// AUTHENTICATED USER KEY
// ========================================

const userKeyGenerator = (req) => {
    if (req.user && req.user._id) {
        return `user:${req.user._id.toString()}`;
    }

    return `ip:${ipKeyGenerator(req.ip)}`;
};

// ========================================
// SHARED CONFIGURATION
// ========================================

const commonOptions = {
    standardHeaders: "draft-7",
    legacyHeaders: false,
    passOnStoreError: false
};

// ========================================
// GLOBAL API RATE LIMITER
// ========================================

const apiLimiter = rateLimit({
    ...commonOptions,

    windowMs: FIFTEEN_MINUTES,

    limit: isProduction ? 300 : 2000,

    handler: rateLimitHandler(
        "Too many requests. Please try again later."
    )
});

// ========================================
// AUTHENTICATION RATE LIMITER
// ========================================

const authLimiter = rateLimit({
    ...commonOptions,

    windowMs: FIFTEEN_MINUTES,

    limit: isProduction ? 10 : 100,

    skipSuccessfulRequests: true,

    handler: rateLimitHandler(
        "Too many authentication attempts. Please try again in 15 minutes."
    )
});

// ========================================
// CHECKOUT RATE LIMITER
// ========================================

const checkoutLimiter = rateLimit({
    ...commonOptions,

    windowMs: FIFTEEN_MINUTES,

    limit: isProduction ? 10 : 100,

    keyGenerator: userKeyGenerator,

    handler: rateLimitHandler(
        "Too many checkout attempts. Please try again later."
    )
});

// ========================================
// IMAGE UPLOAD RATE LIMITER
// ========================================

const uploadLimiter = rateLimit({
    ...commonOptions,

    windowMs: FIFTEEN_MINUTES,

    limit: isProduction ? 20 : 100,

    handler: rateLimitHandler(
        "Too many image upload requests. Please try again later."
    )
});

// ========================================
// PASSWORD CHANGE RATE LIMITER
// ========================================

const passwordLimiter = rateLimit({
    ...commonOptions,

    windowMs: FIFTEEN_MINUTES,

    limit: 5,

    keyGenerator: userKeyGenerator,

    handler: rateLimitHandler(
        "Too many password change attempts. Please try again in 15 minutes."
    )
});

// ========================================
// ADMIN OPERATION RATE LIMITER
// ========================================

const adminLimiter = rateLimit({
    ...commonOptions,

    windowMs: FIFTEEN_MINUTES,

    limit: isProduction ? 200 : 1000,

    keyGenerator: userKeyGenerator,

    handler: rateLimitHandler(
        "Too many administrative requests. Please try again later."
    )
});

// ========================================
// EXPORT RATE LIMITERS
// ========================================

module.exports = {
    apiLimiter,
    authLimiter,
    checkoutLimiter,
    uploadLimiter,
    passwordLimiter,
    adminLimiter
};
