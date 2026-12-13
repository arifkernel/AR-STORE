
const User = require("../models/User");

// Format customer profile
const formatProfile = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
});

// ========================================
// GET CUSTOMER PROFILE
// ========================================

const getProfile = async (req, res) => {
    try {
        const user = await User.findOne({
            _id: req.user._id,
            isActive: true
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            user: formatProfile(user)
        });

    } catch (error) {
        console.error("Get profile error:", error.name);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch profile"
        });
    }
};

// ========================================
// UPDATE CUSTOMER PROFILE
// ========================================

const updateProfile = async (req, res) => {
    try {
        const { name, phone } = req.body || {};

        const updates = {};

        // Validate and update name
        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                name.trim().length < 2 ||
                name.trim().length > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Name must contain between 2 and 100 characters"
                });
            }

            updates.name = name.trim();
        }

        // Validate and update phone number
        if (phone !== undefined) {
            if (typeof phone !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Phone number must be a string"
                });
            }

            const normalizedPhone = phone.trim();

            if (
                normalizedPhone !== "" &&
                !/^[6-9]\d{9}$/.test(normalizedPhone)
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Enter a valid 10-digit Indian mobile number"
                });
            }

            updates.phone = normalizedPhone;
        }

        // Ensure at least one editable field
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid profile fields provided"
            });
        }

        // Update authenticated user's profile
        const user = await User.findOneAndUpdate(
            {
                _id: req.user._id,
                isActive: true
            },
            {
                $set: updates
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: formatProfile(user)
        });

    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: "Invalid profile information"
            });
        }

        console.error(
            "Update profile error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update profile"
        });
    }
};

module.exports = {
    getProfile,
    updateProfile
};
