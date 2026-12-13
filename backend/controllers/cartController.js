
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const mongoose = require("mongoose");

const MAX_QUANTITY = 99;

// Format cart and calculate totals
const formatCart = async (cart) => {
    if (!cart) {
        return {
            items: [],
            totalItems: 0,
            totalPrice: 0
        };
    }

    await cart.populate(
        "items.product",
        "name price originalPrice images stock isActive brand category"
    );

    const items = cart.items.map(item => {
        const product = item.product;

        const available = Boolean(
            product &&
            product.isActive &&
            product.stock >= item.quantity
        );

        return {
            product,
            quantity: item.quantity,
            available,
            subtotal: available
                ? Number(
                    (product.price * item.quantity).toFixed(2)
                )
                : 0
        };
    });

    const totalItems = items.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const totalPrice = items.reduce(
        (total, item) => total + item.subtotal,
        0
    );

    return {
        items,
        totalItems,
        totalPrice: Number(totalPrice.toFixed(2))
    };
};

// Handle cart errors
const handleCartError = (error, res, message) => {
    if (
        error.name === "VersionError" ||
        error.code === 11000
    ) {
        return res.status(409).json({
            success: false,
            message: "Cart was modified. Please refresh and try again."
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid cart data"
        });
    }

    return res.status(500).json({
        success: false,
        message
    });
};

// Get user's cart
const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id
        });

        res.status(200).json({
            success: true,
            cart: await formatCart(cart)
        });

    } catch (error) {
        return handleCartError(
            error,
            res,
            "Failed to fetch cart"
        );
    }
};

// Add product to cart
const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > MAX_QUANTITY
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be between 1 and 99"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        let cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            cart = new Cart({
                user: req.user._id,
                items: []
            });
        }

        const existingItem = cart.items.find(
            item => item.product.equals(product._id)
        );

        const newQuantity = existingItem
            ? existingItem.quantity + quantity
            : quantity;

        // Maximum quantity protection
        if (newQuantity > MAX_QUANTITY) {
            return res.status(400).json({
                success: false,
                message: "Maximum 99 units per product are allowed"
            });
        }

        // Stock protection
        if (newQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: "Insufficient product stock"
            });
        }

        if (existingItem) {
            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product: product._id,
                quantity
            });
        }

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Product added to cart",
            cart: await formatCart(cart)
        });

    } catch (error) {
        return handleCartError(
            error,
            res,
            "Failed to add product to cart"
        );
    }
};

// Update product quantity
const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > MAX_QUANTITY
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be between 1 and 99"
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        if (quantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: "Insufficient product stock"
            });
        }

        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        const item = cart.items.find(
            item => item.product.equals(product._id)
        );

        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart"
            });
        }

        item.quantity = quantity;

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Cart updated successfully",
            cart: await formatCart(cart)
        });

    } catch (error) {
        return handleCartError(
            error,
            res,
            "Failed to update cart"
        );
    }
};

// Remove product from cart
const removeFromCart = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.isValidObjectId(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const cart = await Cart.findOneAndUpdate(
            {
                user: req.user._id,
                "items.product": productId
            },
            {
                $pull: {
                    items: { product: productId }
                },
                $inc: {
                    __v: 1
                }
            },
            {
                new: true
            }
        );

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product removed from cart",
            cart: await formatCart(cart)
        });

    } catch (error) {
        return handleCartError(
            error,
            res,
            "Failed to remove product"
        );
    }
};

// Clear entire cart
const clearCart = async (req, res) => {
    try {
        const cart = await Cart.findOneAndUpdate(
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
            },
            {
                new: true
            }
        );

        res.status(200).json({
            success: true,
            message: "Cart cleared successfully",
            cart: await formatCart(cart)
        });

    } catch (error) {
        return handleCartError(
            error,
            res,
            "Failed to clear cart"
        );
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart
};
