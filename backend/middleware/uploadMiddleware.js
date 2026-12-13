
const multer = require("multer");

// Store images temporarily in memory
const storage = multer.memoryStorage();

// Allowed image formats
const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif"
];

// Validate image type
const fileFilter = (req, file, cb) => {
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPEG, PNG, WEBP and AVIF images are allowed"));
    }
};

// Configure Multer
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    }
});

module.exports = upload;
