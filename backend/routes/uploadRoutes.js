
const express = require("express");

const {
    uploadImages,
    deleteImage
} = require("../controllers/uploadController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

// Upload product images - Admin only
router.post(
    "/",
    protect,
    admin,
    upload.array("images", 5),
    uploadImages
);

// Delete product image - Admin only
router.delete(
    "/",
    protect,
    admin,
    deleteImage
);

module.exports = router;
