
const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            max: 99,
            default: 1,
            validate: {
                validator: Number.isInteger,
                message: "Quantity must be a whole number"
            }
        }
    },
    {
        _id: false
    }
);

const cartSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        items: {
            type: [cartItemSchema],
            default: [],
            validate: {
                validator: function (items) {
                    const ids = items.map(
                        item => item.product.toString()
                    );

                    return new Set(ids).size === ids.length;
                },
                message: "Duplicate products are not allowed"
            }
        }
    },
    {
        timestamps: true,
        optimisticConcurrency: true
    }
);

module.exports = mongoose.model("Cart", cartSchema);
