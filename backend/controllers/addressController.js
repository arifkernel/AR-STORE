
const mongoose = require("mongoose");

const Address = require("../models/Address");
const User = require("../models/User");

const MAX_ADDRESSES = 10;

// ========================================
// CUSTOM ADDRESS ERROR
// ========================================

class AddressError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

// ========================================
// ERROR HANDLING
// ========================================

const handleAddressError = (error, res, message) => {
    if (error instanceof AddressError) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.code === 11000 ||
        error.code === 112 ||
        error.name === "VersionError"
    ) {
        return res.status(409).json({
            success: false,
            message:
                "Address conflict. Please refresh and try again."
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid address information"
        });
    }

    console.error("Address error:", error.name);

    return res.status(500).json({
        success: false,
        message
    });
};

// ========================================
// ALLOWED ADDRESS FIELDS
// ========================================

const getAddressData = (body = {}) => {
    const allowedFields = [
        "label",
        "fullName",
        "phone",
        "address",
        "landmark",
        "city",
        "state",
        "postalCode",
        "country"
    ];

    const data = {};

    for (const field of allowedFields) {
        if (body[field] !== undefined) {
            if (typeof body[field] !== "string") {
                throw new AddressError(
                    `${field} must be a string`
                );
            }

            data[field] = body[field].trim();
        }
    }

    return data;
};

// ========================================
// VALIDATE ADDRESS ID
// ========================================

const validateAddressId = (id) => {
    if (!mongoose.isValidObjectId(id)) {
        throw new AddressError("Invalid address ID");
    }
};

// ========================================
// FORMAT ADDRESS RESPONSE
// ========================================

const formatAddress = (address, defaultAddress) => {
    const data = address.toObject();

    delete data.__v;

    data.isDefault = Boolean(
        defaultAddress &&
        address._id.equals(defaultAddress)
    );

    return data;
};

// ========================================
// SERIALIZE ADDRESS OPERATIONS
// ========================================

const lockUserAddresses = async (userId, session) => {
    const user = await User.findOneAndUpdate(
        {
            _id: userId,
            isActive: true
        },
        {
            $inc: {
                addressVersion: 1,
                __v: 1
            }
        },
        {
            new: true,
            session,
            timestamps: false
        }
    ).select("defaultAddress");

    if (!user) {
        throw new AddressError(
            "User account not found or inactive",
            403
        );
    }

    return user;
};

// ========================================
// UPDATE DEFAULT ADDRESS REFERENCE
// ========================================

const updateDefaultReference = async (
    userId,
    addressId,
    session
) => {
    await User.updateOne(
        {
            _id: userId
        },
        {
            $set: {
                defaultAddress: addressId
            }
        },
        {
            session,
            timestamps: false
        }
    );
};

// ========================================
// GET ALL SAVED ADDRESSES
// ========================================

const getAddresses = async (req, res) => {
    let session;

    try {
        session = await mongoose.startSession();

        let addresses = [];
        let defaultAddress = null;

        await session.withTransaction(async () => {
            const user = await User.findOne({
                _id: req.user._id,
                isActive: true
            })
                .select("defaultAddress")
                .session(session);

            if (!user) {
                throw new AddressError(
                    "User not found",
                    404
                );
            }

            defaultAddress = user.defaultAddress;

            const savedAddresses = await Address.find({
                user: req.user._id
            })
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .session(session);

            addresses = savedAddresses.map(address =>
                formatAddress(address, defaultAddress)
            );

            // Display default address first
            addresses.sort(
                (a, b) =>
                    Number(b.isDefault) -
                    Number(a.isDefault)
            );
        }, {
            readConcern: {
                level: "snapshot"
            }
        });

        return res.status(200).json({
            success: true,
            totalAddresses: addresses.length,
            defaultAddress,
            addresses
        });

    } catch (error) {
        return handleAddressError(
            error,
            res,
            "Failed to fetch addresses"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ========================================
// GET SINGLE ADDRESS
// ========================================

const getAddressById = async (req, res) => {
    let session;

    try {
        validateAddressId(req.params.id);

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {
            const user = await User.findOne({
                _id: req.user._id,
                isActive: true
            })
                .select("defaultAddress")
                .session(session);

            if (!user) {
                throw new AddressError(
                    "User not found",
                    404
                );
            }

            const address = await Address.findOne({
                _id: req.params.id,
                user: req.user._id
            }).session(session);

            if (!address) {
                throw new AddressError(
                    "Address not found",
                    404
                );
            }

            result = formatAddress(
                address,
                user.defaultAddress
            );
        }, {
            readConcern: {
                level: "snapshot"
            }
        });

        return res.status(200).json({
            success: true,
            address: result
        });

    } catch (error) {
        return handleAddressError(
            error,
            res,
            "Failed to fetch address"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ========================================
// ADD NEW ADDRESS
// ========================================

const addAddress = async (req, res) => {
    let session;

    try {
        const data = getAddressData(req.body);

        const { isDefault = false } = req.body || {};

        if (typeof isDefault !== "boolean") {
            throw new AddressError(
                "isDefault must be a boolean"
            );
        }

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {
            // Serialize writes for this customer
            const user = await lockUserAddresses(
                req.user._id,
                session
            );

            const count = await Address.countDocuments({
                user: req.user._id
            }).session(session);

            if (count >= MAX_ADDRESSES) {
                throw new AddressError(
                    "You can save a maximum of 10 addresses"
                );
            }

            const address = new Address({
                ...data,
                user: req.user._id,

                // Legacy field is no longer authoritative
                isDefault: false
            });

            await address.save({ session });

            let defaultAddress = user.defaultAddress;

            if (
                count === 0 ||
                isDefault ||
                !defaultAddress
            ) {
                defaultAddress = address._id;

                await updateDefaultReference(
                    req.user._id,
                    defaultAddress,
                    session
                );
            }

            result = formatAddress(
                address,
                defaultAddress
            );
        });

        return res.status(201).json({
            success: true,
            message: "Address added successfully",
            address: result
        });

    } catch (error) {
        return handleAddressError(
            error,
            res,
            "Failed to add address"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ========================================
// UPDATE SAVED ADDRESS
// ========================================

const updateAddress = async (req, res) => {
    let session;

    try {
        validateAddressId(req.params.id);

        const data = getAddressData(req.body);

        if (Object.keys(data).length === 0) {
            throw new AddressError(
                "No valid address fields provided"
            );
        }

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {
            const user = await lockUserAddresses(
                req.user._id,
                session
            );

            const address = await Address.findOneAndUpdate(
                {
                    _id: req.params.id,
                    user: req.user._id
                },
                {
                    $set: data,
                    $inc: { __v: 1 }
                },
                {
                    new: true,
                    runValidators: true,
                    session
                }
            );

            if (!address) {
                throw new AddressError(
                    "Address not found",
                    404
                );
            }

            result = formatAddress(
                address,
                user.defaultAddress
            );
        });

        return res.status(200).json({
            success: true,
            message: "Address updated successfully",
            address: result
        });

    } catch (error) {
        return handleAddressError(
            error,
            res,
            "Failed to update address"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ========================================
// SET DEFAULT ADDRESS
// ========================================

const setDefaultAddress = async (req, res) => {
    let session;

    try {
        validateAddressId(req.params.id);

        session = await mongoose.startSession();

        let result;

        await session.withTransaction(async () => {
            await lockUserAddresses(
                req.user._id,
                session
            );

            const address = await Address.findOne({
                _id: req.params.id,
                user: req.user._id
            }).session(session);

            if (!address) {
                throw new AddressError(
                    "Address not found",
                    404
                );
            }

            await updateDefaultReference(
                req.user._id,
                address._id,
                session
            );

            result = formatAddress(
                address,
                address._id
            );
        });

        return res.status(200).json({
            success: true,
            message:
                "Default address updated successfully",
            address: result
        });

    } catch (error) {
        return handleAddressError(
            error,
            res,
            "Failed to update default address"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// ========================================
// DELETE SAVED ADDRESS
// ========================================

const deleteAddress = async (req, res) => {
    let session;

    try {
        validateAddressId(req.params.id);

        session = await mongoose.startSession();

        let defaultAddress = null;

        await session.withTransaction(async () => {
            const user = await lockUserAddresses(
                req.user._id,
                session
            );

            const address = await Address.findOne({
                _id: req.params.id,
                user: req.user._id
            }).session(session);

            if (!address) {
                throw new AddressError(
                    "Address not found",
                    404
                );
            }

            defaultAddress = user.defaultAddress;

            const wasDefault = Boolean(
                defaultAddress &&
                address._id.equals(defaultAddress)
            );

            await Address.deleteOne(
                {
                    _id: address._id,
                    user: req.user._id
                },
                {
                    session
                }
            );

            // Assign another default if necessary
            if (wasDefault || !defaultAddress) {
                const nextAddress = await Address.findOne({
                    user: req.user._id
                })
                    .sort({
                        createdAt: -1,
                        _id: -1
                    })
                    .session(session);

                defaultAddress = nextAddress
                    ? nextAddress._id
                    : null;

                await updateDefaultReference(
                    req.user._id,
                    defaultAddress,
                    session
                );
            }
        });

        return res.status(200).json({
            success: true,
            message: "Address deleted successfully",
            defaultAddress
        });

    } catch (error) {
        return handleAddressError(
            error,
            res,
            "Failed to delete address"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

module.exports = {
    getAddresses,
    getAddressById,
    addAddress,
    updateAddress,
    setDefaultAddress,
    deleteAddress
};
