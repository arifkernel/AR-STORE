
const mongoose = require("mongoose");

// Wishlist item schema
const wishlistItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        addedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        _id: false
    }
);

// Wishlist schema
const wishlistSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        items: {
            type: [wishlistItemSchema],
            default: [],

            validate: [
                {
                    validator: function (items) {
                        const productIds = items.map(
                            item => item.product.toString()
                        );

                        return (
                            new Set(productIds).size ===
                            productIds.length
                        );
                    },

                    message:
                        "Duplicate products are not allowed in wishlist"
                },

                {
                    validator: function (items) {
                        return items.length <= 100;
                    },

                    message:
                        "Wishlist cannot contain more than 100 products"
                }
            ]
        }
    },

    {
        timestamps: true,
        optimisticConcurrency: true
    }
);

module.exports = mongoose.model(
    "Wishlist",
    wishlistSchema
);
