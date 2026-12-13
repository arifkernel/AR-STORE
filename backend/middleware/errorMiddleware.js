
const multer = require("multer");

// Handle unknown API routes
const notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
};

// Global error handler
const errorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof multer.MulterError) {
        let message = "Image upload error";

        if (err.code === "LIMIT_FILE_SIZE") {
            message = "Each image must be less than 5 MB";
        }

        if (err.code === "LIMIT_FILE_COUNT") {
            message = "Maximum 5 images are allowed";
        }

        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            message = "Invalid upload field or too many images";
        }

        return res.status(400).json({
            success: false,
            message
        });
    }

    if (err.message === "Only JPEG, PNG, WEBP and AVIF images are allowed") {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    if (err.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid input data"
        });
    }

    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid resource ID"
        });
    }

    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON body"
        });
    }

    if (err.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request body is too large"
        });
    }

    console.error("Server error:", err.name);

    return res.status(500).json({
        success: false,
        message: "Internal server error"
    });
};

module.exports = {
    notFound,
    errorHandler
};
