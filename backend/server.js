
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");

dotenv.config();

// ========================================
// VALIDATE ENVIRONMENT
// ========================================

const validateEnv = require("./config/validateEnv");

try {
    validateEnv();
} catch {
    process.exit(1);
}

const connectDB = require("./config/db");

// ========================================
// IMPORT ROUTES
// ========================================

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const profileRoutes = require("./routes/profileRoutes");
const reviewRoutes = require("./routes/reviewRoutes");

// ========================================
// IMPORT MIDDLEWARE
// ========================================

const {
    apiLimiter,
    authLimiter,
    uploadLimiter
} = require("./middleware/rateLimitMiddleware");

const {
    notFound,
    errorHandler
} = require("./middleware/errorMiddleware");

// ========================================
// APPLICATION CONFIGURATION
// ========================================

const app = express();

const PORT = Number(process.env.PORT || 5000);

const isProduction =
    process.env.NODE_ENV === "production";

app.disable("x-powered-by");

if (isProduction) {
    app.set("trust proxy", 1);
}

// ========================================
// SECURITY HEADERS
// ========================================

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "same-origin"
        },

        strictTransportSecurity: isProduction
            ? {
                maxAge: 31536000,
                includeSubDomains: true
            }
            : false
    })
);

// ========================================
// CORS CONFIGURATION
// ========================================

const allowedOrigins = (
    process.env.CLIENT_URL ||
    (isProduction ? "" : "http://localhost:5173")
)
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) {
                return callback(null, true);
            }

            if (allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            const error = new Error(
                "Origin not allowed by CORS"
            );

            error.statusCode = 403;

            return callback(error);
        },

        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],

        allowedHeaders: [
            "Content-Type",
            "Authorization",
            "Idempotency-Key"
        ],

        exposedHeaders: [
            "RateLimit",
            "RateLimit-Policy",
            "Retry-After"
        ],

        credentials: false,

        maxAge: 600
    })
);

// ========================================
// SAFE REQUEST LOGGING
// ========================================

morgan.token("safe-path", req => {
    return (req.originalUrl || req.url)
        .split("?")[0];
});

app.use(
    morgan(
        ":method :safe-path :status :response-time ms"
    )
);

// ========================================
// API CACHE PROTECTION
// ========================================

app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    next();
});

// ========================================
// GLOBAL RATE LIMITING
// ========================================

app.use("/api", apiLimiter);

// ========================================
// REQUEST BODY CONFIGURATION
// ========================================

app.use(
    express.json({
        limit: "1mb",
        strict: true
    })
);

// ========================================
// ROOT ROUTE
// ========================================

app.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        name: "AR STORE API",
        message:
            "AR STORE API is running successfully!",
        version: "1.0.0"
    });
});

// ========================================
// HEALTH CHECK
// ========================================

app.get("/health", (req, res) => {
    const databaseConnected =
        mongoose.connection.readyState === 1;

    res.setHeader("Cache-Control", "no-store");

    return res
        .status(databaseConnected ? 200 : 503)
        .json({
            success: databaseConnected,
            status: databaseConnected
                ? "healthy"
                : "unavailable"
        });
});

// ========================================
// API ROUTES
// ========================================

app.use(
    "/api/auth",
    authLimiter,
    authRoutes
);

app.use(
    "/api/products",
    productRoutes
);

app.use(
    "/api/upload",
    uploadLimiter,
    uploadRoutes
);

app.use(
    "/api/cart",
    cartRoutes
);

app.use(
    "/api/orders",
    orderRoutes
);

app.use(
    "/api/admin",
    adminRoutes
);

app.use(
    "/api/wishlist",
    wishlistRoutes
);

app.use(
    "/api/profile",
    profileRoutes
);

// Product ratings and reviews
app.use(
    "/api/reviews",
    reviewRoutes
);

// ========================================
// ERROR HANDLING
// ========================================

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (
        error.message ===
        "Origin not allowed by CORS"
    ) {
        return res.status(403).json({
            success: false,
            message: "Request origin is not allowed"
        });
    }

    next(error);
});

app.use(notFound);
app.use(errorHandler);

// ========================================
// SERVER STATE
// ========================================

let server;
let isShuttingDown = false;

// ========================================
// GRACEFUL SHUTDOWN
// ========================================

const shutdown = async (signal, exitCode = 0) => {
    if (isShuttingDown) {
        return;
    }

    isShuttingDown = true;

    console.log(`\n${signal} received.`);
    console.log("Shutting down AR STORE API...");

    const forceShutdown = setTimeout(() => {
        console.error("Forced server shutdown");

        process.exit(1);
    }, 15000);

    forceShutdown.unref();

    try {
        if (server && server.listening) {
            await new Promise((resolve, reject) => {
                server.close(error => {
                    if (error) {
                        return reject(error);
                    }

                    resolve();
                });
            });
        }

        await mongoose.disconnect();

        clearTimeout(forceShutdown);

        console.log("Database connection closed.");
        console.log("Server stopped successfully.");

        process.exit(exitCode);

    } catch (error) {
        console.error(
            "Shutdown failed:",
            error.name
        );

        process.exit(1);
    }
};

// ========================================
// PROCESS ERROR HANDLING
// ========================================

process.on("SIGTERM", () => {
    shutdown("SIGTERM");
});

process.on("SIGINT", () => {
    shutdown("SIGINT");
});

process.on("unhandledRejection", error => {
    console.error(
        "Unhandled rejection:",
        error?.name || "UnknownError"
    );

    shutdown("Unhandled rejection", 1);
});

process.on("uncaughtException", error => {
    console.error(
        "Uncaught exception:",
        error.name
    );

    shutdown("Uncaught exception", 1);
});

// ========================================
// START SERVER
// ========================================

const startServer = async () => {
    try {
        await connectDB();

        server = app.listen(PORT, "0.0.0.0", () => {
            console.log("\n====================================");
            console.log("AR STORE API");
            console.log("====================================");

            console.log(
                `Environment: ${process.env.NODE_ENV || "development"}`
            );

            console.log(`Port: ${PORT}`);

            console.log(
                `Server: http://localhost:${PORT}`
            );

            console.log(
                `Health: http://localhost:${PORT}/health`
            );

            console.log(
                "AR STORE server running successfully!"
            );

            console.log("====================================\n");
        });

        server.requestTimeout = 120000;
        server.headersTimeout = 30000;
        server.keepAliveTimeout = 5000;

        server.on("error", error => {
            console.error(
                "Server error:",
                error.code || error.name
            );

            shutdown("Server error", 1);
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.name
        );

        await mongoose.disconnect();

        process.exit(1);
    }
};

startServer();
