
const User = require("../models/User");

// ========================================
// SECURE PASSWORD CHANGE
// ========================================

const changePassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body || {};

        // Validate required fields
        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string" ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "All password fields are required"
            });
        }

        // Validate password length
        if (
            newPassword.length < 8 ||
            Buffer.byteLength(newPassword, "utf8") > 72 ||
            Buffer.byteLength(currentPassword, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must contain at least 8 characters and must not exceed 72 bytes"
            });
        }

        // Confirm new password
        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New passwords do not match"
            });
        }

        // Retrieve protected account fields
        const user = await User.findOne({
            _id: req.user._id,
            isActive: true
        }).select(
            "+password +tokenVersion +passwordChangedAt"
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // Verify session version again
        if (
            (user.tokenVersion ?? 0) !==
            (req.user.tokenVersion ?? 0)
        ) {
            return res.status(401).json({
                success: false,
                message:
                    "Your session has expired. Please login again."
            });
        }

        // Verify current password
        const isPasswordCorrect =
            await user.matchPassword(currentPassword);

        if (!isPasswordCorrect) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        // Prevent reuse of current password
        const isSamePassword =
            await user.matchPassword(newPassword);

        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message:
                    "New password must be different from your current password"
            });
        }

        // Assign new password
        user.password = newPassword;

        // User model automatically:
        // 1. Hashes the new password
        // 2. Increments tokenVersion
        // 3. Updates passwordChangedAt
        // 4. Checks optimistic concurrency
        await user.save();

        // Prevent caching
        res.set("Cache-Control", "no-store");

        // Require fresh authentication
        return res.status(200).json({
            success: true,
            message:
                "Password changed successfully. Please login again.",
            requiresLogin: true
        });

    } catch (error) {
        // Prevent concurrent password changes
        if (error.name === "VersionError") {
            return res.status(409).json({
                success: false,
                message:
                    "Your account was updated by another request. Please login again and retry."
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid password information"
            });
        }

        console.error(
            "Password change error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to change password"
        });
    }
};

module.exports = {
    changePassword
};
