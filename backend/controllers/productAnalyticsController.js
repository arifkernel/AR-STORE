
const Order = require("../models/Order");

// Get best-selling products and category analytics
const getProductAnalytics = async (req, res) => {
    try {
        const {
            period = "monthly",
            sort = "units"
        } = req.query;

        const allowedPeriods = {
            weekly: 7,
            monthly: 30,
            yearly: 365,
            all: null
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

        if (!["units", "revenue"].includes(sort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sorting option"
            });
        }

        const limit = Math.min(
            50,
            Math.max(
                1,
                parseInt(req.query.limit, 10) || 10
            )
        );

        // Only include paid and delivered orders
        const filter = {
            paymentStatus: "Paid",
            orderStatus: "Delivered"
        };

        // Apply Indian calendar date range
        if (period !== "all") {
            const indianDate = new Date(
                Date.now() + 330 * 60 * 1000
            ).toISOString().slice(0, 10);

            const today = new Date(
                `${indianDate}T00:00:00+05:30`
            );

            const startDate = new Date(
                today.getTime() -
                (allowedPeriods[period] - 1) *
                24 * 60 * 60 * 1000
            );

            const endDate = new Date(
                today.getTime() +
                24 * 60 * 60 * 1000
            );

            filter.deliveredAt = {
                $gte: startDate,
                $lt: endDate
            };
        }

        const sortField =
            sort === "revenue"
                ? "revenue"
                : "unitsSold";

        const [analytics] = await Order.aggregate([

            {
                $match: filter
            },

            // Separate individual order items
            {
                $unwind: "$items"
            },

            {
                $facet: {

                    // Best-selling products
                    topProducts: [
                        {
                            $sort: {
                                deliveredAt: -1
                            }
                        },
                        {
                            $group: {
                                _id: "$items.product",

                                name: {
                                    $first: "$items.name"
                                },

                                image: {
                                    $first: "$items.image"
                                },

                                unitsSold: {
                                    $sum: "$items.quantity"
                                },

                                revenue: {
                                    $sum: {
                                        $multiply: [
                                            "$items.price",
                                            "$items.quantity"
                                        ]
                                    }
                                }
                            }
                        },

                        {
                            $sort: {
                                [sortField]: -1,
                                _id: 1
                            }
                        },

                        {
                            $limit: limit
                        },

                        // Get current product information
                        {
                            $lookup: {
                                from: "products",
                                localField: "_id",
                                foreignField: "_id",
                                as: "product"
                            }
                        },

                        {
                            $unwind: {
                                path: "$product",
                                preserveNullAndEmptyArrays: true
                            }
                        },

                        {
                            $project: {
                                _id: 0,
                                productId: "$_id",
                                name: 1,
                                image: 1,
                                unitsSold: 1,

                                revenue: {
                                    $round: ["$revenue", 2]
                                },

                                category: {
                                    $ifNull: [
                                        "$product.category",
                                        "Unknown"
                                    ]
                                },

                                brand: {
                                    $ifNull: [
                                        "$product.brand",
                                        "Unknown"
                                    ]
                                },

                                currentStock: {
                                    $ifNull: [
                                        "$product.stock",
                                        0
                                    ]
                                },

                                isActive: {
                                    $ifNull: [
                                        "$product.isActive",
                                        false
                                    ]
                                }
                            }
                        }
                    ],

                    // Category performance
                    categoryPerformance: [
                        {
                            $lookup: {
                                from: "products",
                                localField: "items.product",
                                foreignField: "_id",
                                as: "product"
                            }
                        },

                        {
                            $unwind: {
                                path: "$product",
                                preserveNullAndEmptyArrays: true
                            }
                        },

                        {
                            $group: {
                                _id: {
                                    $ifNull: [
                                        "$product.category",
                                        "Unknown"
                                    ]
                                },

                                unitsSold: {
                                    $sum: "$items.quantity"
                                },

                                revenue: {
                                    $sum: {
                                        $multiply: [
                                            "$items.price",
                                            "$items.quantity"
                                        ]
                                    }
                                }
                            }
                        },

                        {
                            $sort: {
                                revenue: -1,
                                _id: 1
                            }
                        },

                        {
                            $project: {
                                _id: 0,
                                category: "$_id",
                                unitsSold: 1,

                                revenue: {
                                    $round: ["$revenue", 2]
                                }
                            }
                        }
                    ],

                    // Overall product sales summary
                    summary: [
                        {
                            $group: {
                                _id: null,

                                totalUnitsSold: {
                                    $sum: "$items.quantity"
                                },

                                totalProductRevenue: {
                                    $sum: {
                                        $multiply: [
                                            "$items.price",
                                            "$items.quantity"
                                        ]
                                    }
                                }
                            }
                        },

                        {
                            $project: {
                                _id: 0,
                                totalUnitsSold: 1,

                                totalProductRevenue: {
                                    $round: [
                                        "$totalProductRevenue",
                                        2
                                    ]
                                }
                            }
                        }
                    ]
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            period,
            sort,
            currency: "INR",

            summary: analytics?.summary?.[0] || {
                totalUnitsSold: 0,
                totalProductRevenue: 0
            },

            topProducts:
                analytics?.topProducts || [],

            categoryPerformance:
                analytics?.categoryPerformance || []
        });

    } catch (error) {
        console.error(
            "Product analytics error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Failed to fetch product analytics"
        });
    }
};

module.exports = {
    getProductAnalytics
};
