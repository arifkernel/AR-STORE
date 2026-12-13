
const mongoose = require("mongoose");
const Product = require("../models/Product");

// Handle product errors
const handleError = (error, res, message) => {
    if (error.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid product data"
        });
    }

    console.error("Admin product error:", error.name);

    return res.status(500).json({
        success: false,
        message
    });
};

// Get all products, including inactive products
const getAdminProducts = async (req, res) => {
    try {
        const {
            search,
            category,
            brand,
            status = "all",
            stockStatus = "all",
            sort = "newest"
        } = req.query;

        const filter = {};

        // Filter by product status
        if (!["all", "active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product status"
            });
        }

        if (status === "active") {
            filter.isActive = true;
        }

        if (status === "inactive") {
            filter.isActive = false;
        }

        // Filter by inventory status
        if (
            ![
                "all",
                "in-stock",
                "low-stock",
                "out-of-stock"
            ].includes(stockStatus)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock status"
            });
        }

        if (stockStatus === "in-stock") {
            filter.stock = { $gt: 5 };
        }

        if (stockStatus === "low-stock") {
            filter.stock = {
                $gt: 0,
                $lte: 5
            };
        }

        if (stockStatus === "out-of-stock") {
            filter.stock = 0;
        }

        // Filter by category
        if (
            typeof category === "string" &&
            category.trim()
        ) {
            filter.category = category.trim();
        }

        // Filter by brand
        if (
            typeof brand === "string" &&
            brand.trim()
        ) {
            filter.brand = brand.trim();
        }

        // Search products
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
                    brand: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                },
                {
                    category: {
                        $regex: safeSearch,
                        $options: "i"
                    }
                }
            ];
        }

        // Sorting options
        const sortOptions = {
            newest: { createdAt: -1 },
            oldest: { createdAt: 1 },
            "price-low": { price: 1 },
            "price-high": { price: -1 },
            "stock-low": { stock: 1 },
            "stock-high": { stock: -1 },
            name: { name: 1 }
        };

        if (
            typeof sort !== "string" ||
            !Object.hasOwn(sortOptions, sort)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sorting option"
            });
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
                parseInt(req.query.limit, 10) || 12
            )
        );

        const [total, products] = await Promise.all([
            Product.countDocuments(filter),

            Product.find(filter)
                .sort({
                    ...sortOptions[sort],
                    _id: 1
                })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean()
        ]);

        return res.status(200).json({
            success: true,
            total,
            page,
            pages: Math.ceil(total / limit),
            products
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to fetch products"
        );
    }
};

// Get individual product including inactive products
const getAdminProductById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findById(id)
            .lean();

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            product
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to fetch product"
        );
    }
};

// Safely increase or decrease product stock
const updateProductStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity, operation } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (
            !Number.isSafeInteger(quantity) ||
            quantity < 1 ||
            quantity > 100000
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be between 1 and 100000"
            });
        }

        if (!["increase", "decrease"].includes(operation)) {
            return res.status(400).json({
                success: false,
                message: "Invalid stock operation"
            });
        }

        const filter = { _id: id };

        const stockChange =
            operation === "increase"
                ? quantity
                : -quantity;

        // Prevent negative inventory
        if (operation === "decrease") {
            filter.stock = {
                $gte: quantity
            };
        } else {
            // Prevent unsafe integer overflow
            filter.stock = {
                $lte: Number.MAX_SAFE_INTEGER - quantity
            };
        }

        // Atomic stock update
        const product = await Product.findOneAndUpdate(
            filter,
            {
                $inc: {
                    stock: stockChange
                }
            },
            {
                new: true
            }
        );

        if (!product) {
            const exists = await Product.exists({
                _id: id
            });

            return res.status(exists ? 409 : 404).json({
                success: false,
                message: exists
                    ? "Stock adjustment exceeds allowed limits"
                    : "Product not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product stock updated successfully",
            product
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to update product stock"
        );
    }
};

// Activate or deactivate a product
const updateProductStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Product status must be true or false"
            });
        }

        const update = {
            isActive
        };

        // Remove inactive products from featured products
        if (!isActive) {
            update.isFeatured = false;
        }

        const product = await Product.findByIdAndUpdate(
            id,
            {
                $set: update
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        return res.status(200).json({
            success: true,

            message: isActive
                ? "Product restored successfully"
                : "Product deactivated successfully",

            product
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to update product status"
        );
    }
};

// Manage featured products
const updateFeaturedStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { isFeatured } = req.body || {};

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        if (typeof isFeatured !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Featured status must be true or false"
            });
        }

        const filter = {
            _id: id
        };

        // Only active products can become featured
        if (isFeatured) {
            filter.isActive = true;
        }

        const product = await Product.findOneAndUpdate(
            filter,
            {
                $set: { isFeatured }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            const exists = await Product.exists({
                _id: id
            });

            return res.status(exists ? 409 : 404).json({
                success: false,
                message: exists
                    ? "Inactive products cannot be featured"
                    : "Product not found"
            });
        }

        return res.status(200).json({
            success: true,

            message: isFeatured
                ? "Product added to featured products"
                : "Product removed from featured products",

            product
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to update featured status"
        );
    }
};

// Get inventory summary
const getInventorySummary = async (req, res) => {
    try {
        const [summary] = await Product.aggregate([
            {
                $group: {
                    _id: null,

                    totalProducts: {
                        $sum: 1
                    },

                    activeProducts: {
                        $sum: {
                            $cond: ["$isActive", 1, 0]
                        }
                    },

                    inactiveProducts: {
                        $sum: {
                            $cond: ["$isActive", 0, 1]
                        }
                    },

                    totalStock: {
                        $sum: "$stock"
                    },

                    lowStockProducts: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        "$isActive",
                                        { $gt: ["$stock", 0] },
                                        { $lte: ["$stock", 5] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    outOfStockProducts: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        "$isActive",
                                        { $eq: ["$stock", 0] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    featuredProducts: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        "$isActive",
                                        "$isFeatured"
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },

                    inventoryValue: {
                        $sum: {
                            $multiply: [
                                "$price",
                                "$stock"
                            ]
                        }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalProducts: 1,
                    activeProducts: 1,
                    inactiveProducts: 1,
                    totalStock: 1,
                    lowStockProducts: 1,
                    outOfStockProducts: 1,
                    featuredProducts: 1,
                    inventoryValue: {
                        $round: ["$inventoryValue", 2]
                    }
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            currency: "INR",

            inventory: summary || {
                totalProducts: 0,
                activeProducts: 0,
                inactiveProducts: 0,
                totalStock: 0,
                lowStockProducts: 0,
                outOfStockProducts: 0,
                featuredProducts: 0,
                inventoryValue: 0
            }
        });

    } catch (error) {
        return handleError(
            error,
            res,
            "Failed to fetch inventory summary"
        );
    }
};

module.exports = {
    getAdminProducts,
    getAdminProductById,
    updateProductStock,
    updateProductStatus,
    updateFeaturedStatus,
    getInventorySummary
};
