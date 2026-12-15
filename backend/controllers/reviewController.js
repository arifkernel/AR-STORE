
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");

// ========================================
// HELPER FUNCTIONS
// ========================================

const validId = id =>
    typeof id === "string" &&
    /^[a-f0-9]{24}$/i.test(id);

const fail = (status, message) => {
    throw Object.assign(new Error(message), { status });
};

const wrap = fn => async (req, res) => {
    try {
        await fn(req, res);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this product."
            });
        }

        const status =
            error.status ||
            (error.name === "ValidationError" ? 400 : 500);

        if (status === 500) {
            console.error("Review error:", error.name);
        }

        res.status(status).json({
            success: false,
            message:
                status === 500
                    ? "Unable to process review request."
                    : error.message
        });
    }
};

const productId = req => {
    if (!validId(req.params.productId)) {
        fail(400, "Invalid product ID.");
    }

    return new mongoose.Types.ObjectId(
        req.params.productId
    );
};

const reviewId = req => {
    if (!validId(req.params.reviewId)) {
        fail(400, "Invalid review ID.");
    }

    return req.params.reviewId;
};

const input = req => {
    const { rating, comment } = req.body || {};

    if (
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5
    ) {
        fail(400, "Select a rating from 1 to 5.");
    }

    if (
        typeof comment !== "string" ||
        comment.trim().length < 3 ||
        comment.trim().length > 1000
    ) {
        fail(
            400,
            "Comment must contain 3 to 1000 characters."
        );
    }

    return {
        rating,
        comment: comment.trim()
    };
};

// ========================================
// VERIFIED PURCHASE CHECK
// Used only for the Verified Purchase badge
// ========================================

const delivered = (user, product, session) =>
    Order.exists({
        user,
        "items.product": product,
        orderStatus: "Delivered"
    }).session(session || null);

// ========================================
// MONGODB TRANSACTION
// ========================================

const transaction = async fn => {
    const session = await mongoose.startSession();

    try {
        return await session.withTransaction(
            () => fn(session)
        );
    } finally {
        await session.endSession();
    }
};

// ========================================
// UPDATE PRODUCT AVERAGE RATING
// ========================================

const syncRating = async (product, session) => {
    const [stats] = await Review.aggregate([
        {
            $match: {
                product,
                isVisible: true
            }
        },
        {
            $group: {
                _id: null,
                rating: { $avg: "$rating" },
                numReviews: { $sum: 1 }
            }
        }
    ]).session(session);

    const result = {
        rating: stats
            ? Math.round(stats.rating * 100) / 100
            : 0,

        numReviews: stats?.numReviews || 0
    };

    await Product.updateOne(
        { _id: product },
        { $set: result },
        { session }
    );

    return result;
};

// ========================================
// GET PRODUCT REVIEWS
// ========================================

const getProductReviews = wrap(async (req, res) => {
    const product = productId(req);

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > 10000 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {
        fail(400, "Invalid pagination.");
    }

    const item = await Product.findOne({
        _id: product,
        isActive: true
    })
        .select("rating numReviews")
        .lean();

    if (!item) {
        fail(404, "Product not found.");
    }

    const filter = {
        product,
        isVisible: true
    };

    const [reviews, totalReviews] = await Promise.all([
        Review.find(filter)
            .select(
                "rating comment isVerifiedPurchase createdAt updatedAt user"
            )
            .populate("user", "name avatar")
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),

        Review.countDocuments(filter)
    ]);

    res.json({
        success: true,
        reviews,
        rating: item.rating,
        numReviews: item.numReviews,
        totalReviews,
        currentPage: page,
        totalPages: Math.ceil(totalReviews / limit)
    });
});

// ========================================
// GET CUSTOMER'S OWN REVIEW
// Purchase is no longer mandatory
// ========================================

const getMyReview = wrap(async (req, res) => {
    const product = productId(req);

    const productExists = await Product.exists({
        _id: product,
        isActive: true
    });

    if (!productExists) {
        fail(404, "Product not found.");
    }

    const [review, purchased] = await Promise.all([
        Review.findOne({
            product,
            user: req.user._id
        }).lean(),

        delivered(req.user._id, product)
    ]);

    res.json({
        success: true,

        review,

        isVerifiedPurchase: Boolean(purchased),

        canReview:
            req.user.role === "customer" &&
            !review
    });
});

// ========================================
// CREATE REVIEW
// All authenticated customers can review
// ========================================

const createReview = wrap(async (req, res) => {
    const product = productId(req);
    const data = input(req);

    if (req.user.role !== "customer") {
        fail(403, "Only customers can review products.");
    }

    const result = await transaction(async session => {
        const productExists = await Product.exists({
            _id: product,
            isActive: true
        }).session(session);

        if (!productExists) {
            fail(404, "Product not found.");
        }

        const existingReview = await Review.exists({
            product,
            user: req.user._id
        }).session(session);

        if (existingReview) {
            fail(
                409,
                "You have already reviewed this product."
            );
        }

        const purchased = await delivered(
            req.user._id,
            product,
            session
        );

        const [review] = await Review.create(
            [
                {
                    ...data,
                    product,
                    user: req.user._id,
                    isVerifiedPurchase: Boolean(purchased),
                    isVisible: true
                }
            ],
            { session }
        );

        return {
            review,
            ...await syncRating(product, session)
        };
    });

    res.status(201).json({
        success: true,
        message: "Review submitted.",
        ...result
    });
});

// ========================================
// UPDATE REVIEW
// ========================================

const updateReview = wrap(async (req, res) => {
    const id = reviewId(req);
    const data = input(req);

    if (req.user.role !== "customer") {
        fail(403, "Only customers can update reviews.");
    }

    const result = await transaction(async session => {
        const review = await Review.findOne({
            _id: id,
            user: req.user._id
        }).session(session);

        if (!review) {
            fail(404, "Review not found.");
        }

        const purchased = await delivered(
            req.user._id,
            review.product,
            session
        );

        Object.assign(review, data);

        review.isVerifiedPurchase = Boolean(purchased);

        await review.save({ session });

        return {
            review,
            ...await syncRating(review.product, session)
        };
    });

    res.json({
        success: true,
        message: "Review updated.",
        ...result
    });
});

// ========================================
// DELETE REVIEW
// ========================================

const deleteReview = wrap(async (req, res) => {
    const id = reviewId(req);

    const result = await transaction(async session => {
        const review = await Review.findOneAndDelete(
            {
                _id: id,
                user: req.user._id
            },
            { session }
        );

        if (!review) {
            fail(404, "Review not found.");
        }

        return syncRating(review.product, session);
    });

    res.json({
        success: true,
        message: "Review deleted.",
        ...result
    });
});

// ========================================
// ADMIN REVIEW MODERATION
// ========================================

const moderateReview = wrap(async (req, res) => {
    if (req.user.role !== "admin") {
        fail(403, "Admin access required.");
    }

    const id = reviewId(req);
    const { isVisible } = req.body || {};

    if (typeof isVisible !== "boolean") {
        fail(400, "isVisible must be a boolean.");
    }

    const result = await transaction(async session => {
        const review = await Review.findByIdAndUpdate(
            id,
            { $set: { isVisible } },
            {
                new: true,
                session
            }
        );

        if (!review) {
            fail(404, "Review not found.");
        }

        return {
            review,
            ...await syncRating(review.product, session)
        };
    });

    res.json({
        success: true,
        message: "Review visibility updated.",
        ...result
    });
});

// ========================================
// GET ALL REVIEWS - ADMIN ONLY
// ========================================

const getAdminReviews = wrap(async (req, res) => {
    if (req.user.role !== "admin") {
        fail(403, "Admin access required.");
    }

    const {
        search = "",
        visibility = "all",
        rating = "all"
    } = req.query;

    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 10);

    if (
        !Number.isInteger(page) ||
        page < 1 ||
        page > 10000 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {
        fail(400, "Invalid pagination.");
    }

    if (
        typeof search !== "string" ||
        search.length > 100 ||
        !["all", "visible", "hidden"].includes(visibility) ||
        !["all", "1", "2", "3", "4", "5"].includes(rating)
    ) {
        fail(400, "Invalid review filters.");
    }

    const filter = {};

    if (visibility !== "all") {
        filter.isVisible = visibility === "visible";
    }

    if (rating !== "all") {
        filter.rating = Number(rating);
    }

    const pipeline = [
        {
            $match: filter
        },

        {
            $lookup: {
                from: Product.collection.name,
                localField: "product",
                foreignField: "_id",
                as: "product"
            }
        },

        {
            $lookup: {
                from: mongoose.model("User").collection.name,
                localField: "user",
                foreignField: "_id",
                as: "user"
            }
        },

        {
            $unwind: {
                path: "$product",
                preserveNullAndEmptyArrays: true
            }
        },

        {
            $unwind: {
                path: "$user",
                preserveNullAndEmptyArrays: true
            }
        },

        {
            $project: {
                rating: 1,
                comment: 1,
                isVisible: 1,
                isVerifiedPurchase: 1,
                createdAt: 1,
                updatedAt: 1,

                "product._id": 1,
                "product.name": 1,

                "user._id": 1,
                "user.name": 1,
                "user.avatar": 1
            }
        }
    ];

    if (search.trim()) {
        const escaped = search
            .trim()
            .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const pattern = new RegExp(escaped, "i");

        pipeline.push({
            $match: {
                $or: [
                    { comment: pattern },
                    { "product.name": pattern },
                    { "user.name": pattern }
                ]
            }
        });
    }

    pipeline.push({
        $facet: {
            reviews: [
                {
                    $sort: {
                        createdAt: -1,
                        _id: -1
                    }
                },
                {
                    $skip: (page - 1) * limit
                },
                {
                    $limit: limit
                }
            ],

            count: [
                {
                    $count: "total"
                }
            ]
        }
    });

    const [result] = await Review.aggregate(pipeline);

    const totalReviews =
        result?.count[0]?.total || 0;

    res.json({
        success: true,
        reviews: result?.reviews || [],
        totalReviews,
        currentPage: page,
        totalPages: Math.ceil(totalReviews / limit)
    });
});

// ========================================
// EXPORT CONTROLLERS
// ========================================

module.exports = {
    getAdminReviews,
    getProductReviews,
    getMyReview,
    createReview,
    updateReview,
    deleteReview,
    moderateReview
};
