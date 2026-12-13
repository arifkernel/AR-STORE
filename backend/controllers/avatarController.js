
const { randomUUID } = require("crypto");

const User = require("../models/User");
const cloudinary = require("../config/cloudinary");

const {
    processAvatarImage,
    ImageProcessingError
} = require("../utils/imageProcessor");

// ========================================
// AVATAR CONFIGURATION
// ========================================

const AVATAR_FOLDER = "ar-store/avatars";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

// ========================================
// EXTRACT CLOUDINARY PUBLIC ID
// ========================================

const getAvatarPublicId = (url, userId) => {
    if (typeof url !== "string" || !url) {
        return null;
    }

    const cloudName =
        process.env.CLOUDINARY_CLOUD_NAME;

    if (!cloudName) {
        return null;
    }

    const prefix =
        `https://res.cloudinary.com/${cloudName}/image/upload/`;

    if (!url.startsWith(prefix)) {
        return null;
    }

    const publicId = url
        .slice(prefix.length)
        .replace(/^v\d+\//, "")
        .replace(/\.[a-zA-Z0-9]+$/, "");

    const userPrefix =
        `${AVATAR_FOLDER}/${userId}/`;

    if (!publicId.startsWith(userPrefix)) {
        return null;
    }

    const filename = publicId.slice(
        userPrefix.length
    );

    if (
        !/^[a-zA-Z0-9_-]+$/.test(filename)
    ) {
        return null;
    }

    return publicId;
};

// ========================================
// UPLOAD PROCESSED AVATAR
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
// SAFE AVATAR CLEANUP
// ========================================

const cleanupAvatar = async (publicId) => {
    if (!publicId) {
        return;
    }

    try {
        const result =
            await cloudinary.uploader.destroy(
                publicId,
                {
                    resource_type: "image",
                    invalidate: true
                }
            );

        if (
            result.result !== "ok" &&
            result.result !== "not found"
        ) {
            console.error(
                "Unexpected avatar cleanup result"
            );
        }

    } catch (error) {
        console.error(
            "Avatar cleanup failed:",
            error.name
        );
    }
};

// ========================================
// UPLOAD CUSTOMER AVATAR
// ========================================

const uploadAvatar = async (req, res) => {
    let newPublicId = null;
    let newAvatarUrl = null;
    let databaseUpdateAttempted = false;
    let avatarSaved = false;

    try {
        if (
            !req.file ||
            !Buffer.isBuffer(req.file.buffer)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile image"
            });
        }

        if (
            req.file.buffer.length > MAX_AVATAR_SIZE
        ) {
            return res.status(413).json({
                success: false,
                message: "Avatar must not exceed 2 MB"
            });
        }

        const user = await User.findOne({
            _id: req.user._id,
            isActive: true
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found"
            });
        }

        const oldAvatar = user.avatar || "";

        // Decode, resize and optimize image
        const processed =
            await processAvatarImage(
                req.file.buffer
            );

        // Generate unique user-specific public ID
        newPublicId =
            `${AVATAR_FOLDER}/${user._id}/${randomUUID()}`;

        const result = await uploadToCloudinary(
            processed.buffer,
            newPublicId
        );

        newAvatarUrl = result.secure_url;

        // Prevent concurrent avatar overwrite conflicts
        databaseUpdateAttempted = true;

        const updatedUser =
            await User.findOneAndUpdate(
                {
                    _id: user._id,
                    isActive: true,
                    avatar: oldAvatar
                },
                {
                    $set: {
                        avatar: newAvatarUrl
                    },
                    $inc: {
                        __v: 1
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!updatedUser) {
            await cleanupAvatar(newPublicId);

            return res.status(409).json({
                success: false,
                message:
                    "Profile image changed. Please refresh and try again."
            });
        }

        avatarSaved = true;

        // Delete previous avatar after successful update
        const oldPublicId = getAvatarPublicId(
            oldAvatar,
            user._id.toString()
        );

        if (
            oldPublicId &&
            oldPublicId !== newPublicId
        ) {
            await cleanupAvatar(oldPublicId);
        }

        return res.status(200).json({
            success: true,
            message: "Profile image updated successfully",

            avatar: updatedUser.avatar,

            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                phone: updatedUser.phone,
                avatar: updatedUser.avatar,
                role: updatedUser.role
            }
        });

    } catch (error) {
        // Clean up only if the new avatar is not saved
        if (newPublicId && !avatarSaved) {
            if (!databaseUpdateAttempted) {
                await cleanupAvatar(newPublicId);
            } else {
                try {
                    const currentUser =
                        await User.findById(
                            req.user._id
                        ).select("avatar");

                    if (
                        !currentUser ||
                        currentUser.avatar !== newAvatarUrl
                    ) {
                        await cleanupAvatar(newPublicId);
                    }

                } catch (cleanupError) {
                    // Avoid deleting a potentially saved avatar
                    console.error(
                        "Avatar cleanup verification failed"
                    );
                }
            }
        }

        if (error instanceof ImageProcessingError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        console.error(
            "Avatar upload failed:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update profile image"
        });
    }
};

// ========================================
// REMOVE CUSTOMER AVATAR
// ========================================

const removeAvatar = async (req, res) => {
    try {
        const user = await User.findOne({
            _id: req.user._id,
            isActive: true
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User account not found"
            });
        }

        const oldAvatar = user.avatar || "";

        if (!oldAvatar) {
            return res.status(200).json({
                success: true,
                message: "No profile image to remove",
                avatar: ""
            });
        }

        // Update database before deleting cloud image
        const updatedUser =
            await User.findOneAndUpdate(
                {
                    _id: user._id,
                    isActive: true,
                    avatar: oldAvatar
                },
                {
                    $set: {
                        avatar: ""
                    },
                    $inc: {
                        __v: 1
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );

        if (!updatedUser) {
            return res.status(409).json({
                success: false,
                message:
                    "Profile image changed. Please refresh and try again."
            });
        }

        const publicId = getAvatarPublicId(
            oldAvatar,
            user._id.toString()
        );

        if (publicId) {
            await cleanupAvatar(publicId);
        }

        return res.status(200).json({
            success: true,
            message: "Profile image removed successfully",

            avatar: "",

            user: {
                id: updatedUser._id,
                name: updatedUser.name,
                email: updatedUser.email,
                phone: updatedUser.phone,
                avatar: updatedUser.avatar,
                role: updatedUser.role
            }
        });

    } catch (error) {
        console.error(
            "Avatar removal failed:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to remove profile image"
        });
    }
};

module.exports = {
    uploadAvatar,
    removeAvatar
};
