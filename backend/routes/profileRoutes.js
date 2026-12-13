
const express = require("express");

const router = express.Router();

// ========================================
// AUTHENTICATION MIDDLEWARE
// ========================================

const {
    protect
} = require("../middleware/authMiddleware");

// ========================================
// RATE LIMITING MIDDLEWARE
// ========================================

const {
    passwordLimiter,
    uploadLimiter
} = require("../middleware/rateLimitMiddleware");

// ========================================
// PROFILE CONTROLLER
// ========================================

const {
    getProfile,
    updateProfile
} = require("../controllers/profileController");

// ========================================
// PASSWORD CONTROLLER
// ========================================

const {
    changePassword
} = require("../controllers/passwordController");

// ========================================
// AVATAR CONTROLLER
// ========================================

const {
    uploadAvatar,
    removeAvatar
} = require("../controllers/avatarController");

// ========================================
// ADDRESS CONTROLLER
// ========================================

const {
    getAddresses,
    getAddressById,
    addAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress
} = require("../controllers/addressController");

// ========================================
// PROFILE VALIDATORS
// ========================================

const {
    updateProfileValidation,
    changePasswordValidation,
    addressValidation,
    addressIdValidation,
    validateAvatarUpload,
    validateProfile
} = require("../middleware/profileValidator");

// ========================================
// PROTECT ALL PROFILE ROUTES
// ========================================

router.use(protect);

router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");

    next();
});

// ========================================
// CUSTOMER PROFILE ROUTES
// ========================================

router.get(
    "/",
    getProfile
);

router.patch(
    "/",
    updateProfileValidation,
    validateProfile,
    updateProfile
);

// ========================================
// PASSWORD MANAGEMENT
// ========================================

router.put(
    "/password",
    passwordLimiter,
    changePasswordValidation,
    validateProfile,
    changePassword
);

// ========================================
// PROFILE IMAGE MANAGEMENT
// ========================================

router.post(
    "/avatar",
    uploadLimiter,
    validateAvatarUpload,
    uploadAvatar
);

router.delete(
    "/avatar",
    removeAvatar
);

// ========================================
// CUSTOMER ADDRESS MANAGEMENT
// ========================================

router.get(
    "/addresses",
    getAddresses
);

router.get(
    "/addresses/:id",
    addressIdValidation,
    validateProfile,
    getAddressById
);

router.post(
    "/addresses",
    addressValidation(),
    validateProfile,
    addAddress
);

router.patch(
    "/addresses/:id",
    addressIdValidation,
    addressValidation(true),
    validateProfile,
    updateAddress
);

router.patch(
    "/addresses/:id/default",
    addressIdValidation,
    validateProfile,
    setDefaultAddress
);

router.delete(
    "/addresses/:id",
    addressIdValidation,
    validateProfile,
    deleteAddress
);

// ========================================
// EXPORT ROUTER
// ========================================

module.exports = router;
