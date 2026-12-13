
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

// Get admin dashboard statistics
const getDashboardStats = async (req, res) => {
    try {
        const [
            totalCustomers,
            activeCustomers,
            totalProducts,
            activeProducts,
            totalOrders,
            pendingOrders,
            deliveredOrders,
            cancelledOrders,
            revenueData,
            lowStockCount,
            outOfStockCount,
            recentOrders,
            lowStockProducts,
            orderStatusData
        ] = await Promise.all([

            // Total registered customers
            User.countDocuments({
                role: "customer"
            }),

            // Active customers
            User.countDocuments({
                role: "customer",
                isActive: true
            }),

            // Total products
            Product.countDocuments(),

            // Active products
            Product.countDocuments({
                isActive: true
            }),

            // Total orders
            Order.countDocuments(),

            // Pending orders
            Order.countDocuments({
                orderStatus: "Pending"
            }),

            // Delivered orders
            Order.countDocuments({
                orderStatus: "Delivered"
            }),

            // Cancelled orders
            Order.countDocuments({
                orderStatus: "Cancelled"
            }),

            // Recorded revenue
            Order.aggregate([
                {
                    $match: {
                        paymentStatus: "Paid",
                        orderStatus: "Delivered"
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalRevenue: {
                            $sum: "$totalPrice"
                        },
                        paidOrders: {
                            $sum: 1
                        }
                    }
                }
            ]),

            // Low-stock product count
            Product.countDocuments({
                isActive: true,
                stock: {
                    $gt: 0,
                    $lte: 5
                }
            }),

            // Out-of-stock product count
            Product.countDocuments({
                isActive: true,
                stock: 0
            }),

            // Latest 5 orders
            Order.find()
                .populate("user", "name email")
                .select(
                    "orderNumber user totalPrice paymentStatus paymentMethod orderStatus createdAt"
                )
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),

            // Low-stock and out-of-stock products
            Product.find({
                isActive: true,
                stock: { $lte: 5 }
            })
                .select(
                    "name brand category stock price images"
                )
                .sort({ stock: 1, name: 1 })
                .limit(10)
                .lean(),

            // Order status distribution
            Order.aggregate([
                {
                    $group: {
                        _id: "$orderStatus",
                        count: {
                            $sum: 1
                        }
                    }
                }
            ])
        ]);

        const totalRevenue =
            revenueData[0]?.totalRevenue || 0;

        const paidOrders =
            revenueData[0]?.paidOrders || 0;

        const averageOrderValue =
            paidOrders > 0
                ? totalRevenue / paidOrders
                : 0;

        // Initialize all order statuses
        const orderStatusDistribution = {
            Pending: 0,
            Confirmed: 0,
            Processing: 0,
            Shipped: 0,
            "Out for Delivery": 0,
            Delivered: 0,
            Cancelled: 0
        };

        for (const item of orderStatusData) {
            orderStatusDistribution[item._id] =
                item.count;
        }

        return res.status(200).json({
            success: true,

            statistics: {
                totalCustomers,
                activeCustomers,
                totalProducts,
                activeProducts,
                totalOrders,
                pendingOrders,
                deliveredOrders,
                cancelledOrders,

                totalRevenue: Number(
                    totalRevenue.toFixed(2)
                ),

                paidOrders,

                averageOrderValue: Number(
                    averageOrderValue.toFixed(2)
                ),

                lowStockCount,
                outOfStockCount,
                currency: "INR"
            },

            orderStatusDistribution,
            recentOrders,
            lowStockProducts
        });

    } catch (error) {
        console.error(
            "Dashboard statistics error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard statistics"
        });
    }
};

module.exports = {
    getDashboardStats
};
