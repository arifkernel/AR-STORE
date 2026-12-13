
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        rating: {
            type: Number,
            required: true,
            min: 1,
            max: 5,
            validate: {
                validator: Number.isInteger,
                message: "Rating must be a whole number"
            }
        },

        comment: {
            type: String,
            required: true,
            trim: true,
            minlength: 3,
            maxlength: 1000
        },

        isVerifiedPurchase: {
            type: Boolean,
            default: false
        },

        isVisible: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

reviewSchema.index(
    { product: 1, user: 1 },
    { unique: true }
);

reviewSchema.index({
    product: 1,
    isVisible: 1,
    createdAt: -1
});

module.exports = mongoose.model("Review", reviewSchema);
