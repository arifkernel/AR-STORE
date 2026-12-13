
const sharp = require("sharp");

// ========================================
// IMAGE SECURITY CONFIGURATION
// ========================================

const MAX_PIXELS = 25000000;

const IMAGE_CONFIG = {
    product: {
        maxSize: 5 * 1024 * 1024,
        width: 1200,
        height: 1200,
        quality: 85,
        formats: ["jpeg", "png", "webp", "heif"]
    },

    avatar: {
        maxSize: 2 * 1024 * 1024,
        width: 400,
        height: 400,
        quality: 85,
        formats: ["jpeg", "png", "webp"]
    }
};

// ========================================
// CUSTOM IMAGE ERROR
// ========================================

class ImageProcessingError extends Error {
    constructor(message, statusCode = 400) {
        super(message);

        this.name = "ImageProcessingError";
        this.statusCode = statusCode;
    }
}

// ========================================
// SECURE IMAGE PROCESSING
// ========================================

const processImage = async (
    buffer,
    type = "product"
) => {
    const config = IMAGE_CONFIG[type];

    if (!config) {
        throw new ImageProcessingError(
            "Invalid image processing type"
        );
    }

    if (
        !Buffer.isBuffer(buffer) ||
        buffer.length === 0
    ) {
        throw new ImageProcessingError(
            "Invalid or empty image file"
        );
    }

    if (buffer.length > config.maxSize) {
        throw new ImageProcessingError(
            "Image exceeds the maximum allowed size",
            413
        );
    }

    try {
        const image = sharp(buffer, {
            limitInputPixels: MAX_PIXELS,
            failOn: "warning",
            animated: false
        });

        const metadata = await image.metadata();

        // Validate decoded image format
        if (
            !metadata.format ||
            !config.formats.includes(metadata.format)
        ) {
            throw new ImageProcessingError(
                "Unsupported image format"
            );
        }

        // Allow AVIF but reject other HEIF variants
        if (
            metadata.format === "heif" &&
            metadata.compression !== "av1"
        ) {
            throw new ImageProcessingError(
                "Unsupported HEIF image format"
            );
        }

        // Validate image dimensions
        if (
            !metadata.width ||
            !metadata.height ||
            metadata.width * metadata.height > MAX_PIXELS
        ) {
            throw new ImageProcessingError(
                "Image resolution exceeds the allowed limit"
            );
        }

        // Reject animated or multi-page images
        if (
            metadata.pages &&
            metadata.pages > 1
        ) {
            throw new ImageProcessingError(
                "Animated images are not supported"
            );
        }

        // Correct image orientation
        image.rotate();

        // Resize according to image type
        if (type === "avatar") {
            image.resize({
                width: config.width,
                height: config.height,
                fit: "cover",
                position: "centre"
            });
        } else {
            image.resize({
                width: config.width,
                height: config.height,
                fit: "inside",
                withoutEnlargement: true
            });
        }

        // Re-encode as WebP
        // Sharp removes metadata by default
        const result = await image
            .webp({
                quality: config.quality,
                effort: 4
            })
            .toBuffer({
                resolveWithObject: true
            });

        if (
            result.data.length === 0 ||
            result.data.length > config.maxSize
        ) {
            throw new ImageProcessingError(
                "Processed image exceeds the allowed size"
            );
        }

        return {
            buffer: result.data,
            format: "webp",
            mimetype: "image/webp",
            width: result.info.width,
            height: result.info.height,
            size: result.info.size
        };

    } catch (error) {
        if (error instanceof ImageProcessingError) {
            throw error;
        }

        throw new ImageProcessingError(
            "Image is corrupted, invalid or cannot be processed"
        );
    }
};

// ========================================
// PRODUCT IMAGE PROCESSOR
// ========================================

const processProductImage = async (buffer) => {
    return processImage(buffer, "product");
};

// ========================================
// CUSTOMER AVATAR PROCESSOR
// ========================================

const processAvatarImage = async (buffer) => {
    return processImage(buffer, "avatar");
};

module.exports = {
    processProductImage,
    processAvatarImage,
    ImageProcessingError
};
