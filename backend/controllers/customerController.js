
const mongoose = require("mongoose");
const User = require("../models/User");
const Order = require("../models/Order");

// Get all customers
const getAllCustomers = async (req, res) => {
    try {
        const {
            search,
            status = "all"
        } = req.query;

        const filter = {
            role: "customer"
        };

        // Filter by account status
        if (!["all", "active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer status"
            });
        }

        if (status === "active") {
            filter.isActive = true;
        }

        if (status === "inactive") {
            filter.isActive = false;
        }

        // Search customers by name or email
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
                    name: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                },
                {
                    email: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                }
            ];
        }

        // Pagination
        const page = Math.min(
            10000,
            Math.max(
                1,
                parseInt(req.query.page, 10) || 1
            )
        );

        const limit = Math.min(
            50,
            Math.max(
                1,
                parseInt(req.query.limit, 10) || 10
            )
        );

        const [total, customers] = await Promise.all([
            User.countDocuments(filter),

            User.find(filter)
                .select(
                    "name email phone avatar role isActive createdAt updatedAt"
                )
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean()
        ]);

        // Get order statistics for listed customers
        const customerIds = customers.map(
            customer => customer._id
        );

        const orderStats = await Order.aggregate([
            {
                $match: {
                    user: { $in: customerIds }
                }
            },
            {
                $group: {
                    _id: "$user",

                    totalOrders: {
                        $sum: 1
                    },

                    deliveredOrders: {
                        $sum: {
                            $cond: [
                                {
                                    $eq: [
                                        "$orderStatus",
                                        "Delivered"
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    totalSpent: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        {
                                            $eq: [
                                                "$paymentStatus",
                                                "Paid"
                                            ]
                                        },
                                        {
                                            $eq: [
                                                "$orderStatus",
                                                "Delivered"
                                            ]
                                        }
                                    ]
                                },
                                "$totalPrice",
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        const statsMap = new Map(
            orderStats.map(item => [
                item._id.toString(),
                item
            ])
        );

        const formattedCustomers = customers.map(
            customer => {
                const stats = statsMap.get(
                    customer._id.toString()
                );

                return {
                    ...customer,

                    totalOrders:
                        stats?.totalOrders || 0,

                    deliveredOrders:
                        stats?.deliveredOrders || 0,

                    totalSpent: Number(
                        (stats?.totalSpent || 0)
                            .toFixed(2)
                    )
                };
            }
        );

        return res.status(200).json({
            success: true,
            total,
            page,
            pages: Math.ceil(total / limit),
            customers: formattedCustomers
        });

    } catch (error) {
        console.error(
            "Customer listing error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customers"
        });
    }
};

// Get individual customer details
const getCustomerById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        const customer = await User.findOne({
            _id: id,
            role: "customer"
        })
            .select(
                "name email phone avatar role isActive createdAt updatedAt"
            )
            .lean();

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        const [
            totalOrders,
            deliveredOrders,
            cancelledOrders,
            spendingData
        ] = await Promise.all([

            Order.countDocuments({
                user: customer._id
            }),

            Order.countDocuments({
                user: customer._id,
                orderStatus: "Delivered"
            }),

            Order.countDocuments({
                user: customer._id,
                orderStatus: "Cancelled"
            }),

            Order.aggregate([
                {
                    $match: {
                        user: customer._id,
                        paymentStatus: "Paid",
                        orderStatus: "Delivered"
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalSpent: {
                            $sum: "$totalPrice"
                        }
                    }
                }
            ])
        ]);

        return res.status(200).json({
            success: true,
            customer,

            statistics: {
                totalOrders,
                deliveredOrders,
                cancelledOrders,

                totalSpent: Number(
                    (spendingData[0]?.totalSpent || 0)
                        .toFixed(2)
                ),

                currency: "INR"
            }
        });

    } catch (error) {
        console.error(
            "Customer details error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customer details"
        });
    }
};

// Activate or deactivate customer account
const updateCustomerStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Account status must be true or false"
            });
        }

        // Prevent administrator account modification
        const customer = await User.findOneAndUpdate(
            {
                _id: id,
                role: "customer"
            },
            {
                $set: { isActive }
            },
            {
                new: true,
                runValidators: true
            }
        ).select(
            "name email phone avatar role isActive createdAt updatedAt"
        );

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        return res.status(200).json({
            success: true,

            message: isActive
                ? "Customer account activated successfully"
                : "Customer account deactivated successfully",

            customer
        });

    } catch (error) {
        console.error(
            "Customer status error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to update customer status"
        });
    }
};

// Get customer's order history
const getCustomerOrders = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid customer ID"
            });
        }

        const customer = await User.findOne({
            _id: id,
            role: "customer"
        }).select("name email");

        if (!customer) {
            return res.status(404).json({
                success: false,
                message: "Customer not found"
            });
        }

        const page = Math.min(
            10000,
            Math.max(
                1,
                parseInt(req.query.page, 10) || 1
            )
        );

        const limit = Math.min(
            50,
            Math.max(
                1,
                parseInt(req.query.limit, 10) || 10
            )
        );

        const filter = {
            user: customer._id
        };

        const [total, orders] = await Promise.all([
            Order.countDocuments(filter),

            Order.find(filter)
                .select("-idempotencyKey -__v")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean()
        ]);

        return res.status(200).json({
            success: true,
            customer,
            total,
            page,
            pages: Math.ceil(total / limit),
            orders
        });

    } catch (error) {
        console.error(
            "Customer orders error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch customer orders"
        });
    }
};

module.exports = {
    getAllCustomers,
    getCustomerById,
    updateCustomerStatus,
    getCustomerOrders
};
