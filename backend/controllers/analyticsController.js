
const Order = require("../models/Order");

const TIMEZONE = "Asia/Kolkata";

// Get Indian calendar date
const getIndianDate = (date) => {
    return new Date(date.getTime() + 330 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
};

// Get sales and revenue analytics
const getSalesAnalytics = async (req, res) => {
    try {
        const { period = "weekly" } = req.query;

        const allowedPeriods = {
            daily: 1,
            weekly: 7,
            monthly: 30,
            yearly: 365
        };

        if (
            typeof period !== "string" ||
            !Object.hasOwn(allowedPeriods, period)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid analytics period"
            });
        }

        const days = allowedPeriods[period];

        const now = new Date();

        const today = new Date(
            `${getIndianDate(now)}T00:00:00+05:30`
        );

        const startDate = new Date(
            today.getTime() -
            (days - 1) * 24 * 60 * 60 * 1000
        );

        const endDate = new Date(
            today.getTime() +
            24 * 60 * 60 * 1000
        );

        const dateFilter = {
            $gte: startDate,
            $lt: endDate
        };

        const [
            salesData,
            orderData,
            paymentData
        ] = await Promise.all([

            // Revenue from paid and delivered orders
            Order.aggregate([
                {
                    $match: {
                        paymentStatus: "Paid",
                        orderStatus: "Delivered",
                        deliveredAt: dateFilter
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$deliveredAt",
                                timezone: TIMEZONE
                            }
                        },
                        revenue: {
                            $sum: "$totalPrice"
                        },
                        sales: {
                            $sum: 1
                        },
                        unitsSold: {
                            $sum: {
                                $sum: "$items.quantity"
                            }
                        }
                    }
                },
                {
                    $sort: { _id: 1 }
                }
            ]),

            // Orders placed during selected period
            Order.aggregate([
                {
                    $match: {
                        createdAt: dateFilter
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m-%d",
                                date: "$createdAt",
                                timezone: TIMEZONE
                            }
                        },
                        orders: {
                            $sum: 1
                        },
                        cancelledOrders: {
                            $sum: {
                                $cond: [
                                    {
                                        $eq: [
                                            "$orderStatus",
                                            "Cancelled"
                                        ]
                                    },
                                    1,
                                    0
                                ]
                            }
                        }
                    }
                },
                {
                    $sort: { _id: 1 }
                }
            ]),

            // Payment method distribution
            Order.aggregate([
                {
                    $match: {
                        createdAt: dateFilter,
                        orderStatus: {
                            $ne: "Cancelled"
                        }
                    }
                },
                {
                    $group: {
                        _id: "$paymentMethod",
                        orders: {
                            $sum: 1
                        },
                        amount: {
                            $sum: "$totalPrice"
                        }
                    }
                }
            ])
        ]);

        // Create lookup maps
        const salesMap = new Map(
            salesData.map(item => [item._id, item])
        );

        const ordersMap = new Map(
            orderData.map(item => [item._id, item])
        );

        // Fill missing dates with zero values
        const chartData = [];

        for (let i = 0; i < days; i++) {
            const currentDate = new Date(
                startDate.getTime() +
                i * 24 * 60 * 60 * 1000
            );

            const date = getIndianDate(currentDate);

            const sales = salesMap.get(date);
            const orders = ordersMap.get(date);

            chartData.push({
                date,

                revenue: Number(
                    (sales?.revenue || 0).toFixed(2)
                ),

                sales: sales?.sales || 0,

                unitsSold: sales?.unitsSold || 0,

                orders: orders?.orders || 0,

                cancelledOrders:
                    orders?.cancelledOrders || 0
            });
        }

        // Calculate analytics summary
        const summary = chartData.reduce(
            (total, item) => {
                total.revenue += item.revenue;
                total.sales += item.sales;
                total.unitsSold += item.unitsSold;
                total.orders += item.orders;

                total.cancelledOrders +=
                    item.cancelledOrders;

                return total;
            },
            {
                revenue: 0,
                sales: 0,
                unitsSold: 0,
                orders: 0,
                cancelledOrders: 0
            }
        );

        summary.revenue = Number(
            summary.revenue.toFixed(2)
        );

        summary.averageOrderValue =
            summary.sales > 0
                ? Number(
                    (
                        summary.revenue /
                        summary.sales
                    ).toFixed(2)
                )
                : 0;

        summary.cancellationRate =
            summary.orders > 0
                ? Number(
                    (
                        summary.cancelledOrders /
                        summary.orders * 100
                    ).toFixed(2)
                )
                : 0;

        // Payment method breakdown
        const paymentMethods = {
            COD: {
                orders: 0,
                amount: 0
            },
            DEMO_ONLINE: {
                orders: 0,
                amount: 0
            }
        };

        for (const item of paymentData) {
            if (Object.hasOwn(paymentMethods, item._id)) {
                paymentMethods[item._id] = {
                    orders: item.orders,
                    amount: Number(
                        item.amount.toFixed(2)
                    )
                };
            }
        }

        return res.status(200).json({
            success: true,

            period,
            currency: "INR",
            timezone: TIMEZONE,

            dateRange: {
                start: getIndianDate(startDate),
                end: getIndianDate(today)
            },

            summary,
            chartData,
            paymentMethods
        });

    } catch (error) {
        console.error(
            "Sales analytics error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch sales analytics"
        });
    }
};

module.exports = {
    getSalesAnalytics
};
