
const mongoose = require("mongoose");
const { randomUUID } = require("crypto");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

// Generate unique order number
const generateOrderNumber = () => {
    return `AR-${randomUUID().toUpperCase()}`;
};

// Custom order error
class OrderError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

// Handle order errors
const handleOrderError = (error, res, message) => {
    if (error instanceof OrderError) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid order or shipping details"
        });
    }

    if (
        error.name === "VersionError" ||
        error.code === 11000
    ) {
        return res.status(409).json({
            success: false,
            message: "Order conflict. Please refresh and try again."
        });
    }

    console.error("Order error:", error.name);

    return res.status(500).json({
        success: false,
        message
    });
};

// Remove internal fields from order response
const sanitizeOrder = (order) => {
    const data = order.toObject();

    delete data.idempotencyKey;
    delete data.__v;

    return data;
};

// Verify repeated checkout details
const verifyCheckout = (
    order,
    shippingAddress,
    paymentMethod
) => {
    const fields = [
        "fullName",
        "phone",
        "address",
        "landmark",
        "city",
        "state",
        "postalCode",
        "country"
    ];

    const sameAddress = fields.every(field =>
        (order.shippingAddress[field] || "") ===
        (shippingAddress[field] || "")
    );

    if (
        !sameAddress ||
        order.paymentMethod !== paymentMethod
    ) {
        throw new OrderError(
            "Checkout key was already used with different order details",
            409
        );
    }
};

// Place order
const createOrder = async (req, res) => {
    let session;
    let idempotencyKey;
    let normalizedAddress;
    let paymentMethod;

    try {
        const {
            shippingAddress,
            paymentMethod: selectedPayment = "COD"
        } = req.body || {};

        paymentMethod = selectedPayment;

        // Validate checkout key
        idempotencyKey = req.get("Idempotency-Key");

        if (
            typeof idempotencyKey !== "string" ||
            !/^[a-zA-Z0-9_-]{16,100}$/.test(idempotencyKey)
        ) {
            throw new OrderError(
                "A valid Idempotency-Key header is required"
            );
        }

        if (
            !shippingAddress ||
            typeof shippingAddress !== "object" ||
            Array.isArray(shippingAddress)
        ) {
            throw new OrderError(
                "Shipping address is required"
            );
        }

        if (!["COD", "DEMO_ONLINE"].includes(paymentMethod)) {
            throw new OrderError(
                "Invalid payment method"
            );
        }

        normalizedAddress = {
            fullName: shippingAddress.fullName,
            phone: shippingAddress.phone,
            address: shippingAddress.address,
            landmark: shippingAddress.landmark || "",
            city: shippingAddress.city,
            state: shippingAddress.state,
            postalCode: shippingAddress.postalCode,
            country: "India"
        };

        // Check for an existing checkout
        const existingOrder = await Order.findOne({
            user: req.user._id,
            idempotencyKey
        });

        if (existingOrder) {
            verifyCheckout(
                existingOrder,
                normalizedAddress,
                paymentMethod
            );

            return res.status(200).json({
                success: true,
                message: "Order already placed successfully",
                duplicate: true,
                order: sanitizeOrder(existingOrder)
            });
        }

        session = await mongoose.startSession();

        let createdOrder;
        let duplicate = false;

        await session.withTransaction(async () => {

            duplicate = false;

            // Check again inside transaction
            const previousOrder = await Order.findOne({
                user: req.user._id,
                idempotencyKey
            }).session(session);

            if (previousOrder) {
                verifyCheckout(
                    previousOrder,
                    normalizedAddress,
                    paymentMethod
                );

                createdOrder = previousOrder;
                duplicate = true;

                return;
            }

            // Get customer cart
            const cart = await Cart.findOne({
                user: req.user._id
            }).session(session);

            if (!cart || cart.items.length === 0) {
                throw new OrderError(
                    "Your cart is empty"
                );
            }

            const orderItems = [];
            let itemsPriceInPaise = 0;

            // Validate products and deduct stock
            for (const item of cart.items) {

                if (
                    !Number.isInteger(item.quantity) ||
                    item.quantity < 1 ||
                    item.quantity > 99
                ) {
                    throw new OrderError(
                        "Invalid cart quantity"
                    );
                }

                const product = await Product.findOneAndUpdate(
                    {
                        _id: item.product,
                        isActive: true,
                        stock: { $gte: item.quantity }
                    },
                    {
                        $inc: {
                            stock: -item.quantity
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!product) {
                    throw new OrderError(
                        "A product is unavailable or has insufficient stock",
                        409
                    );
                }

                const priceInPaise = Math.round(
                    product.price * 100
                );

                if (
                    !Number.isSafeInteger(priceInPaise) ||
                    priceInPaise < 0
                ) {
                    throw new OrderError(
                        "Invalid product price",
                        409
                    );
                }

                orderItems.push({
                    product: product._id,
                    name: product.name,
                    image: product.images?.[0]?.url || "",
                    price: priceInPaise / 100,
                    quantity: item.quantity
                });

                itemsPriceInPaise +=
                    priceInPaise * item.quantity;

                if (!Number.isSafeInteger(itemsPriceInPaise)) {
                    throw new OrderError(
                        "Order total exceeds allowed limits"
                    );
                }
            }

            // Calculate final prices
            const itemsPrice = itemsPriceInPaise / 100;

            const shippingPrice =
                itemsPrice >= 999 ? 0 : 49;

            const taxPrice = 0;

            const totalInPaise =
                itemsPriceInPaise + shippingPrice * 100;

            if (!Number.isSafeInteger(totalInPaise)) {
                throw new OrderError(
                    "Order total exceeds allowed limits"
                );
            }

            const totalPrice = totalInPaise / 100;

            // Create order
            const orders = await Order.create(
                [
                    {
                        user: req.user._id,
                        orderNumber: generateOrderNumber(),
                        idempotencyKey,
                        items: orderItems,

                        shippingAddress: normalizedAddress,

                        paymentMethod,
                        paymentStatus: "Pending",

                        itemsPrice,
                        shippingPrice,
                        taxPrice,
                        totalPrice,
                        currency: "INR",

                        orderStatus: "Pending",
                        paidAt: null
                    }
                ],
                { session }
            );

            createdOrder = orders[0];

            // Clear cart after order creation
            cart.items = [];

            await cart.save({ session });
        });

        return res.status(duplicate ? 200 : 201).json({
            success: true,
            message: duplicate
                ? "Order already placed successfully"
                : "Order placed successfully",
            duplicate,
            order: sanitizeOrder(createdOrder)
        });

    } catch (error) {

        // Recover from concurrent duplicate checkout
        if (
            error.code === 11000 &&
            idempotencyKey &&
            normalizedAddress
        ) {
            try {
                const existingOrder = await Order.findOne({
                    user: req.user._id,
                    idempotencyKey
                });

                if (existingOrder) {
                    verifyCheckout(
                        existingOrder,
                        normalizedAddress,
                        paymentMethod
                    );

                    return res.status(200).json({
                        success: true,
                        message: "Order already placed successfully",
                        duplicate: true,
                        order: sanitizeOrder(existingOrder)
                    });
                }

            } catch (lookupError) {
                return handleOrderError(
                    lookupError,
                    res,
                    "Failed to recover existing order"
                );
            }
        }

        return handleOrderError(
            error,
            res,
            "Failed to place order"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// Get customer's order history
const getMyOrders = async (req, res) => {
    try {
        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(
                1,
                parseInt(req.query.limit, 10) || 10
            )
        );

        const filter = {
            user: req.user._id
        };

        const total = await Order.countDocuments(filter);

        const orders = await Order.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        return res.status(200).json({
            success: true,
            total,
            page,
            pages: Math.ceil(total / limit),
            orders: orders.map(sanitizeOrder)
        });

    } catch (error) {
        return handleOrderError(
            error,
            res,
            "Failed to fetch order history"
        );
    }
};

// Get individual order
const getOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            throw new OrderError("Invalid order ID");
        }

        const filter = {
            _id: id
        };

        // Customers can only access their own orders
        if (req.user.role !== "admin") {
            filter.user = req.user._id;
        }

        const order = await Order.findOne(filter);

        if (!order) {
            throw new OrderError(
                "Order not found",
                404
            );
        }

        return res.status(200).json({
            success: true,
            order: sanitizeOrder(order)
        });

    } catch (error) {
        return handleOrderError(
            error,
            res,
            "Failed to fetch order"
        );
    }
};

// Cancel customer's order
const cancelOrder = async (req, res) => {
    let session;

    try {
        const { id } = req.params;

        const {
            reason = "Cancelled by customer"
        } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            throw new OrderError("Invalid order ID");
        }

        if (
            typeof reason !== "string" ||
            reason.trim().length > 500
        ) {
            throw new OrderError(
                "Invalid cancellation reason"
            );
        }

        session = await mongoose.startSession();

        let cancelledOrder;

        await session.withTransaction(async () => {

            const order = await Order.findOne({
                _id: id,
                user: req.user._id
            }).session(session);

            if (!order) {
                throw new OrderError(
                    "Order not found",
                    404
                );
            }

            if (order.orderStatus === "Cancelled") {
                throw new OrderError(
                    "Order is already cancelled",
                    409
                );
            }

            const cancellableStatuses = [
                "Pending",
                "Confirmed"
            ];

            if (
                !cancellableStatuses.includes(
                    order.orderStatus
                )
            ) {
                throw new OrderError(
                    "This order can no longer be cancelled",
                    409
                );
            }

            if (order.paymentStatus === "Paid") {
                throw new OrderError(
                    "Please contact support to cancel a paid order",
                    409
                );
            }

            // Restore product stock
            for (const item of order.items) {
                const result = await Product.updateOne(
                    {
                        _id: item.product
                    },
                    {
                        $inc: {
                            stock: item.quantity
                        }
                    },
                    {
                        session
                    }
                );

                if (result.matchedCount !== 1) {
                    throw new OrderError(
                        "Unable to restore product inventory",
                        409
                    );
                }
            }

            order.orderStatus = "Cancelled";
            order.cancelledAt = new Date();

            order.cancellationReason =
                reason.trim() || "Cancelled by customer";

            await order.save({ session });

            cancelledOrder = order;
        });

        return res.status(200).json({
            success: true,
            message: "Order cancelled successfully",
            order: sanitizeOrder(cancelledOrder)
        });

    } catch (error) {
        return handleOrderError(
            error,
            res,
            "Failed to cancel order"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

module.exports = {
    createOrder,
    getMyOrders,
    getOrderById,
    cancelOrder
};
