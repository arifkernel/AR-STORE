
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

// Allowed order status transitions
const statusTransitions = {
    Pending: ["Confirmed", "Cancelled"],
    Confirmed: ["Processing", "Cancelled"],
    Processing: ["Shipped", "Cancelled"],
    Shipped: ["Out for Delivery"],
    "Out for Delivery": ["Delivered"],
    Delivered: [],
    Cancelled: []
};

// Custom admin order error
class AdminOrderError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.statusCode = statusCode;
    }
}

// Handle errors
const handleError = (error, res, message) => {
    if (error instanceof AdminOrderError) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message
        });
    }

    if (error.name === "VersionError") {
        return res.status(409).json({
            success: false,
            message: "Order was modified. Please refresh and try again."
        });
    }

    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid order data"
        });
    }

    console.error("Admin order error:", error.name);

    return res.status(500).json({
        success: false,
        message
    });
};

// Get all customer orders
const getAllOrders = async (req, res) => {
    try {
        const {
            status,
            paymentStatus,
            search
        } = req.query;

        const filter = {};

        if (status !== undefined) {
            if (
                typeof status !== "string" ||
                !Object.keys(statusTransitions).includes(status)
            ) {
                throw new AdminOrderError(
                    "Invalid order status"
                );
            }

            filter.orderStatus = status;
        }

        if (paymentStatus !== undefined) {
            if (
                !["Pending", "Paid", "Failed", "Refunded"]
                    .includes(paymentStatus)
            ) {
                throw new AdminOrderError(
                    "Invalid payment status"
                );
            }

            filter.paymentStatus = paymentStatus;
        }

        if (
            typeof search === "string" &&
            search.trim()
        ) {
            const safeSearch = search
                .trim()
                .slice(0, 100)
                .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            filter.$or = [
                {
                    orderNumber: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                },
                {
                    "shippingAddress.fullName": {
                        $regex: safeSearch,
                        $options: "i"
                    }
                }
            ];
        }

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

        const total = await Order.countDocuments(filter);

        const orders = await Order.find(filter)
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        return res.status(200).json({
            success: true,
            total,
            page,
            pages: Math.ceil(total / limit),
            orders
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to fetch orders"
        );
    }
};

// Update order delivery status
const updateOrderStatus = async (req, res) => {
    let session;

    try {
        const { id } = req.params;

        const {
            orderStatus,
            trackingNumber,
            cancellationReason
        } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            throw new AdminOrderError(
                "Invalid order ID"
            );
        }

        if (
            typeof orderStatus !== "string" ||
            !Object.keys(statusTransitions)
                .includes(orderStatus)
        ) {
            throw new AdminOrderError(
                "Invalid order status"
            );
        }

        if (
            trackingNumber !== undefined &&
            (
                typeof trackingNumber !== "string" ||
                trackingNumber.trim().length > 100
            )
        ) {
            throw new AdminOrderError(
                "Invalid tracking number"
            );
        }

        if (
            cancellationReason !== undefined &&
            (
                typeof cancellationReason !== "string" ||
                cancellationReason.trim().length > 500
            )
        ) {
            throw new AdminOrderError(
                "Invalid cancellation reason"
            );
        }

        session = await mongoose.startSession();

        let updatedOrder;

        await session.withTransaction(async () => {

            const order = await Order.findById(id)
                .session(session);

            if (!order) {
                throw new AdminOrderError(
                    "Order not found",
                    404
                );
            }

            const allowedStatuses =
                statusTransitions[order.orderStatus];

            if (!allowedStatuses.includes(orderStatus)) {
                throw new AdminOrderError(
                    `Cannot change order from ${order.orderStatus} to ${orderStatus}`,
                    409
                );
            }

            // Cancel order and restore inventory
            if (orderStatus === "Cancelled") {

                if (order.paymentStatus === "Paid") {
                    throw new AdminOrderError(
                        "Paid orders require a refund workflow",
                        409
                    );
                }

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
                        throw new AdminOrderError(
                            "Unable to restore product inventory",
                            409
                        );
                    }
                }

                order.cancelledAt = new Date();

                order.cancellationReason =
                    cancellationReason?.trim() ||
                    "Cancelled by administrator";
            }

            // Update tracking number
            if (trackingNumber !== undefined) {
                order.trackingNumber =
                    trackingNumber.trim();
            }

            // Shipping information
            if (orderStatus === "Shipped") {

                if (!order.trackingNumber) {
                    throw new AdminOrderError(
                        "Tracking number is required"
                    );
                }

                if (
                    order.paymentMethod === "DEMO_ONLINE" &&
                    order.paymentStatus !== "Paid"
                ) {
                    throw new AdminOrderError(
                        "Online payment must be completed before shipping",
                        409
                    );
                }

                order.shippedAt = new Date();
            }

            // Delivery information
            if (orderStatus === "Delivered") {
                order.deliveredAt = new Date();
            }

            order.orderStatus = orderStatus;

            await order.save({ session });

            updatedOrder = order;
        });

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully",
            order: updatedOrder
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to update order status"
        );

    } finally {
        if (session) {
            await session.endSession();
        }
    }
};

// Update payment status
const updatePaymentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { paymentStatus } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            throw new AdminOrderError(
                "Invalid order ID"
            );
        }

        if (!["Paid", "Failed"].includes(paymentStatus)) {
            throw new AdminOrderError(
                "Invalid payment status"
            );
        }

        const order = await Order.findById(id);

        if (!order) {
            throw new AdminOrderError(
                "Order not found",
                404
            );
        }

        if (order.orderStatus === "Cancelled") {
            throw new AdminOrderError(
                "Cannot update payment for a cancelled order",
                409
            );
        }

        if (
            ["Paid", "Refunded"].includes(
                order.paymentStatus
            )
        ) {
            throw new AdminOrderError(
                "Payment has already been finalized",
                409
            );
        }

        if (
            order.paymentMethod === "COD" &&
            order.orderStatus !== "Delivered"
        ) {
            throw new AdminOrderError(
                "COD payment can only be updated after delivery",
                409
            );
        }

        order.paymentStatus = paymentStatus;

        if (paymentStatus === "Paid") {
            order.paidAt = new Date();
        } else {
            order.paidAt = null;
        }

        await order.save();

        return res.status(200).json({
            success: true,
            message: "Payment status updated successfully",
            order
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to update payment status"
        );
    }
};

module.exports = {
    getAllOrders,
    updateOrderStatus,
    updatePaymentStatus
};
