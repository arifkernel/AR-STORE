
const { randomUUID } = require("crypto");

const cloudinary = require("../config/cloudinary");
const Product = require("../models/Product");

const {
    processProductImage,
    ImageProcessingError
} = require("../utils/imageProcessor");

// ========================================
// CLOUDINARY CONFIGURATION
// ========================================

const PRODUCT_FOLDER = "ar-store/products";

const MAX_IMAGES = 5;

const MAX_FILE_SIZE = 5 * 1024 * 1024;

// ========================================
// VALIDATE PRODUCT IMAGE PUBLIC ID
// ========================================

const isValidPublicId = (publicId) => {
    return (
        typeof publicId === "string" &&
        publicId.length <= 200 &&
        /^ar-store\/products\/[a-zA-Z0-9_-]+$/
            .test(publicId)
    );
};

// ========================================
// UPLOAD PROCESSED IMAGE
// ========================================

const uploadToCloudinary = (buffer, publicId) => {
    return new Promise((resolve, reject) => {
        const uploadStream =
            cloudinary.uploader.upload_stream(
                {
                    resource_type: "image",
                    public_id: publicId,
                    format: "webp",
                    allowed_formats: ["webp"],
                    overwrite: false,
                    unique_filename: false,
                    timeout: 60000
                },
                (error, result) => {
                    if (error) {
                        return reject(error);
                    }

                    if (
                        !result ||
                        !result.secure_url ||
                        result.public_id !== publicId
                    ) {
                        return reject(
                            new Error(
                                "Invalid Cloudinary upload result"
                            )
                        );
                    }

                    resolve(result);
                }
            );

        uploadStream.on("error", reject);

        uploadStream.end(buffer);
    });
};

// ========================================
// CLEAN UP UNPUBLISHED FAILED UPLOADS
// ========================================

const cleanupUploadedImages = async (publicIds) => {
    for (const publicId of publicIds) {
        try {
            if (!isValidPublicId(publicId)) {
                continue;
            }

            const linkedProduct = await Product.exists({
                "images.publicId": publicId
            });

            if (linkedProduct) {
                continue;
            }

            await cloudinary.uploader.destroy(
                publicId,
                {
                    resource_type: "image",
                    invalidate: true
                }
            );

        } catch (error) {
            console.error(
                "Image cleanup failed:",
                error.name
            );
        }
    }
};

// ========================================
// UPLOAD PRODUCT IMAGES
// ========================================

const uploadImages = async (req, res) => {
    const uploadedImages = [];
    const attemptedPublicIds = [];

    try {
        const files = req.files;

        if (
            !Array.isArray(files) ||
            files.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select at least one image"
            });
        }

        if (files.length > MAX_IMAGES) {
            return res.status(400).json({
                success: false,
                message: "Maximum 5 images are allowed"
            });
        }

        // Validate uploaded files
        for (const file of files) {
            if (
                !Buffer.isBuffer(file.buffer) ||
                file.buffer.length === 0
            ) {
                throw new ImageProcessingError(
                    "Invalid image file"
                );
            }

            if (file.buffer.length > MAX_FILE_SIZE) {
                throw new ImageProcessingError(
                    "Each image must not exceed 5 MB",
                    413
                );
            }
        }

        // Process all images before cloud upload
        const processedImages = [];

        for (const file of files) {
            const processed =
                await processProductImage(file.buffer);

            processedImages.push(processed);
        }

        // Upload optimized images
        for (const image of processedImages) {
            const publicId =
                `${PRODUCT_FOLDER}/${randomUUID()}`;

            attemptedPublicIds.push(publicId);

            const result = await uploadToCloudinary(
                image.buffer,
                publicId
            );

            uploadedImages.push({
                url: result.secure_url,
                publicId: result.public_id
            });
        }

        return res.status(201).json({
            success: true,
            message: "Images uploaded successfully",
            count: uploadedImages.length,
            images: uploadedImages
        });

    } catch (error) {
        if (attemptedPublicIds.length > 0) {
            await cleanupUploadedImages(
                attemptedPublicIds
            );
        }

        if (error instanceof ImageProcessingError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        console.error(
            "Product image upload failed:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to upload product images"
        });
    }
};

// ========================================
// PROTECTED PRODUCT IMAGE DELETION
// ========================================

const deleteImage = async (req, res) => {
    try {
        const { publicId } = req.body || {};

        if (!isValidPublicId(publicId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product image public ID"
            });
        }

        const linkedProduct = await Product.exists({
            "images.publicId": publicId
        });

        if (linkedProduct) {
            return res.status(409).json({
                success: false,
                message:
                    "Remove the image from its product first"
            });
        }

        // Permanent deletion is intentionally disabled.
        // Prevent race conditions and broken product images.

        return res.status(403).json({
            success: false,
            code: "DIRECT_IMAGE_DELETION_DISABLED",
            message:
                "Permanent image deletion is disabled. Unused images must be removed through maintenance."
        });

    } catch (error) {
        console.error(
            "Image deletion check failed:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to verify image"
        });
    }
};

module.exports = {
    uploadImages,
    deleteImage
};
