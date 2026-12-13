
const mongoose = require("mongoose");
const Product = require("../models/Product");

// ========================================
// ALLOWED PRODUCT FIELDS
// ========================================

const getProductData = (body = {}, isUpdate = false) => {
    const allowedFields = [
        "name",
        "description",
        "price",
        "originalPrice",
        "category",
        "brand",
        "images",
        "specifications"
    ];

    // Inventory fields are permitted during creation only
    if (!isUpdate) {
        allowedFields.push(
            "stock",
            "isFeatured",
            "isActive"
        );
    }

    const data = {};

    for (const field of allowedFields) {
        if (body[field] !== undefined) {
            data[field] = body[field];
        }
    }

    return data;
};

// Escape regular expression characters
const escapeRegex = (value) => {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
};

// Validate product pricing
const isValidPricing = (price, originalPrice) => {
    if (
        typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0
    ) {
        return false;
    }

    if (originalPrice === undefined || originalPrice === null) {
        return true;
    }

    return (
        typeof originalPrice === "number" &&
        Number.isFinite(originalPrice) &&
        originalPrice >= 0 &&
        (
            originalPrice === 0 ||
            originalPrice >= price
        )
    );
};

// Handle product errors
const handleProductError = (error, res, message) => {
    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid product information"
        });
    }

    if (
        error.name === "VersionError" ||
        error.code === 11000
    ) {
        return res.status(409).json({
            success: false,
            message:
                "Product conflict. Please refresh and try again."
        });
    }

    console.error("Product error:", error.name);

    return res.status(500).json({
        success: false,
        message
    });
};

// ========================================
// GET ALL ACTIVE PRODUCTS
// ========================================

const getProducts = async (req, res) => {
    try {
        const {
            search,
            category,
            brand,
            minPrice,
            maxPrice,
            featured,
            sort
        } = req.query;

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

        const filter = {
            isActive: true
        };

        // Product search
        if (
            typeof search === "string" &&
            search.trim()
        ) {
            const keyword = escapeRegex(
                search.trim().slice(0, 100)
            );

            filter.$or = [
                {
                    name: {
                        $regex: keyword,
                        $options: "i"
                    }
                },
                {
                    description: {
                        $regex: keyword,
                        $options: "i"
                    }
                },
                {
                    brand: {
                        $regex: keyword,
                        $options: "i"
                    }
                }
            ];
        }

        // Category filter
        if (
            typeof category === "string" &&
            category.trim()
        ) {
            filter.category = category.trim();
        }

        // Brand filter
        if (
            typeof brand === "string" &&
            brand.trim()
        ) {
            filter.brand = brand.trim();
        }

        // Price filters
        if (
            minPrice !== undefined ||
            maxPrice !== undefined
        ) {
            filter.price = {};

            if (minPrice !== undefined) {
                const value = Number(minPrice);

                if (
                    typeof minPrice !== "string" ||
                    !minPrice.trim() ||
                    !Number.isFinite(value) ||
                    value < 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid minimum price"
                    });
                }

                filter.price.$gte = value;
            }

            if (maxPrice !== undefined) {
                const value = Number(maxPrice);

                if (
                    typeof maxPrice !== "string" ||
                    !maxPrice.trim() ||
                    !Number.isFinite(value) ||
                    value < 0
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Invalid maximum price"
                    });
                }

                filter.price.$lte = value;
            }

            if (
                filter.price.$gte !== undefined &&
                filter.price.$lte !== undefined &&
                filter.price.$gte > filter.price.$lte
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Minimum price cannot exceed maximum price"
                });
            }
        }

        // Featured products
        if (featured === "true") {
            filter.isFeatured = true;
        }

        // Product sorting
        const sortOptions = {
            newest: { createdAt: -1, _id: -1 },
            oldest: { createdAt: 1, _id: 1 },
            "price-low": { price: 1, _id: 1 },
            "price-high": { price: -1, _id: -1 },
            rating: { rating: -1, _id: -1 },
            name: { name: 1, _id: 1 }
        };

        const sortBy =
            typeof sort === "string" &&
            Object.hasOwn(sortOptions, sort)
                ? sortOptions[sort]
                : sortOptions.newest;

        const [products, totalProducts] =
            await Promise.all([
                Product.find(filter)
                    .sort(sortBy)
                    .skip((page - 1) * limit)
                    .limit(limit)
                    .select("-__v -createdBy"),

                Product.countDocuments(filter)
            ]);

        return res.status(200).json({
            success: true,
            count: products.length,
            totalProducts,
            currentPage: page,
            totalPages: Math.ceil(totalProducts / limit),
            products
        });

    } catch (error) {
        return handleProductError(
            error,
            res,
            "Failed to fetch products"
        );
    }
};

// ========================================
// GET SINGLE ACTIVE PRODUCT
// ========================================

const getProductById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findOne({
            _id: req.params.id,
            isActive: true
        }).select("-__v -createdBy");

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
        return handleProductError(
            error,
            res,
            "Failed to fetch product"
        );
    }
};

// ========================================
// CREATE PRODUCT — ADMIN ONLY
// ========================================

const createProduct = async (req, res) => {
    try {
        const data = getProductData(req.body);

        if (
            !isValidPricing(
                data.price,
                data.originalPrice
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid product pricing"
            });
        }

        if (
            data.stock !== undefined &&
            (
                !Number.isSafeInteger(data.stock) ||
                data.stock < 0
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid product stock"
            });
        }

        // Inactive products cannot be featured
        if (data.isActive === false) {
            data.isFeatured = false;
        }

        const product = await Product.create({
            ...data,
            createdBy: req.user._id
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            product
        });

    } catch (error) {
        return handleProductError(
            error,
            res,
            "Failed to create product"
        );
    }
};

// ========================================
// UPDATE PRODUCT — ADMIN ONLY
// ========================================

const updateProduct = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const restrictedFields = [
            "stock",
            "isActive",
            "isFeatured"
        ];

        const containsRestrictedFields =
            restrictedFields.some(field =>
                Object.hasOwn(req.body || {}, field)
            );

        if (containsRestrictedFields) {
            return res.status(400).json({
                success: false,
                message:
                    "Use dedicated inventory endpoints to update stock, product status or featured status"
            });
        }

        const data = getProductData(req.body, true);

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid product fields provided"
            });
        }

        const existingProduct = await Product.findById(
            req.params.id
        );

        if (!existingProduct) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        // Validate final pricing combination
        const finalPrice =
            data.price !== undefined
                ? data.price
                : existingProduct.price;

        const finalOriginalPrice =
            data.originalPrice !== undefined
                ? data.originalPrice
                : existingProduct.originalPrice;

        if (
            !isValidPricing(
                finalPrice,
                finalOriginalPrice
            )
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Original price cannot be lower than selling price"
            });
        }

        // Update only permitted fields
        // Prevent conflicting concurrent price updates
        const product = await Product.findOneAndUpdate(
            {
                _id: req.params.id,
                price: existingProduct.price,
                originalPrice:
                    existingProduct.originalPrice ?? null
            },
            {
                $set: data,
                $inc: { __v: 1 }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(409).json({
                success: false,
                message:
                    "Product pricing changed. Please refresh and try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product
        });

    } catch (error) {
        return handleProductError(
            error,
            res,
            "Failed to update product"
        );
    }
};

// ========================================
// SOFT DELETE PRODUCT — ADMIN ONLY
// ========================================

const deleteProduct = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID"
            });
        }

        const product = await Product.findOneAndUpdate(
            {
                _id: req.params.id
            },
            {
                $set: {
                    isActive: false,
                    isFeatured: false
                },
                $inc: { __v: 1 }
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
            message: "Product deactivated successfully"
        });

    } catch (error) {
        return handleProductError(
            error,
            res,
            "Failed to deactivate product"
        );
    }
};

module.exports = {
    getProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
