
const mongoose = require("mongoose");

const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const Cart = require("../models/Cart");

// Custom wishlist error
class WishlistError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

// Handle wishlist errors
const handleWishlistError = (error, res, message) => {
    if (error instanceof WishlistError) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    if (
        error.name === "VersionError" ||
        error.code === 11000
    ) {
        return res.status(409).json({
            success: false,
            message: "Wishlist conflict. Please refresh and try again."
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid wishlist data"
        });
    }

    console.error("Wishlist error:", error.name);

    return res.status(500).json({
        success: false,
        message
    });
};

// Format wishlist response
const formatWishlist = async (wishlist) => {
    if (!wishlist) {
        return {
            items: [],
            totalItems: 0
        };
    }

    await wishlist.populate({
        path: "items.product",
        select:
            "name price originalPrice images stock category brand rating numReviews isActive"
    });

    const items = wishlist.items.map(item => ({
        product: item.product,
        addedAt: item.addedAt,

        available: Boolean(
            item.product &&
            item.product.isActive &&
            item.product.stock > 0
        )
    }));

    return {
        items,
        totalItems: items.length
    };
};

// Get customer's wishlist
const getWishlist = async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({
            user: req.user._id
        });

        return res.status(200).json({
            success: true,
            wishlist: await formatWishlist(wishlist)
        });

    } catch (error) {
        return handleWishlistError(
            error,
            res,
            "Failed to fetch wishlist"
        );
    }
};

// Add product to wishlist
const addToWishlist = async (req, res) => {
    try {
        const { productId } = req.body || {};

        if (!mongoose.isValidObjectId(productId)) {
            throw new WishlistError(
                "Invalid product ID"
            );
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true
        });

        if (!product) {
            throw new WishlistError(
                "Product not found",
                404
            );
        }

        let wishlist = await Wishlist.findOne({
            user: req.user._id
        });

        if (!wishlist) {
            wishlist = new Wishlist({
                user: req.user._id,
                items: []
            });
        }

        // Prevent duplicate products
        const alreadyExists = wishlist.items.some(
            item => item.product.equals(product._id)
        );

        if (alreadyExists) {
            return res.status(200).json({
                success: true,
                message: "Product is already in your wishlist",
                wishlist: await formatWishlist(wishlist)
            });
        }

        // Maximum wishlist capacity
        if (wishlist.items.length >= 100) {
            throw new WishlistError(
                "Wishlist cannot contain more than 100 products"
            );
        }

        wishlist.items.push({
            product: product._id,
            addedAt: new Date()
        });

        await wishlist.save();

        return res.status(200).json({
            success: true,
            message: "Product added to wishlist",
            wishlist: await formatWishlist(wishlist)
        });

    } catch (error) {
        return handleWishlistError(
            error,
            res,
            "Failed to add product to wishlist"
        );
    }
};

// Remove product from wishlist
const removeFromWishlist = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.isValidObjectId(productId)) {
            throw new WishlistError(
                "Invalid product ID"
            );
        }

        const wishlist = await Wishlist.findOneAndUpdate(
            {
                user: req.user._id
            },
            {
                $pull: {
                    items: {
                        product: productId
                    }
                },

                $inc: {
                    __v: 1
                }
            },
            {
                new: true
            }
        );

        return res.status(200).json({
            success: true,
            message: "Product removed from wishlist",
            wishlist: await formatWishlist(wishlist)
        });

    } catch (error) {
        return handleWishlistError(
            error,
            res,
            "Failed to remove product from wishlist"
        );
    }
};

// Clear entire wishlist
const clearWishlist = async (req, res) => {
    try {
        await Wishlist.findOneAndUpdate(
            {
                user: req.user._id
            },
            {
                $set: {
                    items: []
                },

                $inc: {
                    __v: 1
                }
            }
        );

        return res.status(200).json({
            success: true,
            message: "Wishlist cleared successfully",

            wishlist: {
                items: [],
                totalItems: 0
            }
        });

    } catch (error) {
        return handleWishlistError(
            error,
            res,
            "Failed to clear wishlist"
        );
    }
};

// Move wishlist product to shopping cart
const moveToCart = async (req, res) => {
    let session;

    try {
        const { productId } = req.params;
        const { quantity = 1 } = req.body || {};

        if (!mongoose.isValidObjectId(productId)) {
            throw new WishlistError(
                "Invalid product ID"
            );
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
        ) {
            throw new WishlistError(
                "Quantity must be between 1 and 99"
            );
        }

        session = await mongoose.startSession();

        await session.withTransaction(async () => {

            // Get customer's wishlist
            const wishlist = await Wishlist.findOne({
                user: req.user._id
            }).session(session);

            if (!wishlist) {
                throw new WishlistError(
                    "Wishlist not found",
                    404
                );
            }

            const wishlistItem = wishlist.items.find(
                item => item.product.equals(productId)
            );

            if (!wishlistItem) {
                throw new WishlistError(
                    "Product is not in your wishlist",
                    404
                );
            }

            // Verify product availability
            const product = await Product.findOne({
                _id: productId,
                isActive: true
            }).session(session);

            if (!product) {
                throw new WishlistError(
                    "Product is no longer available",
                    404
                );
            }

            if (product.stock < quantity) {
                throw new WishlistError(
                    "Insufficient product stock",
                    409
                );
            }

            // Get or create shopping cart
            let cart = await Cart.findOne({
                user: req.user._id
            }).session(session);

            if (!cart) {
                cart = new Cart({
                    user: req.user._id,
                    items: []
                });
            }

            const existingItem = cart.items.find(
                item => item.product.equals(product._id)
            );

            if (existingItem) {
                const newQuantity =
                    existingItem.quantity + quantity;

                if (newQuantity > 99) {
                    throw new WishlistError(
                        "Maximum cart quantity is 99"
                    );
                }

                if (newQuantity > product.stock) {
                    throw new WishlistError(
                        "Insufficient product stock",
                        409
                    );
                }

                existingItem.quantity = newQuantity;

            } else {
                cart.items.push({
                    product: product._id,
                    quantity
                });
            }

            // Save updated cart
            await cart.save({ session });

            // Remove product from wishlist
            wishlist.items = wishlist.items.filter(
                item => !item.product.equals(productId)
            );

            await wishlist.save({ session });
        });

        return res.status(200).json({
            success: true,
            message: "Product moved to cart successfully",
            productId,
            quantity
        });

    } catch (error) {
        return handleWishlistError(
            error,
            res,
            "Failed to move product to cart"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

module.exports = {
    getWishlist,
    addToWishlist,
    removeFromWishlist,
    clearWishlist,
    moveToCart
};
