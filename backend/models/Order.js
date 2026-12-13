
const mongoose = require("mongoose");

// Order item schema
const orderItemSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true
    },
    name: {
        type: String,
        required: true
    },
    image: {
        type: String,
        default: ""
    },
    price: {
        type: Number,
        required: true,
        min: 0
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        max: 99,
        validate: Number.isInteger
    }
}, { _id: false });

// Shipping address schema
const shippingAddressSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    address: {
        type: String,
        required: true,
        trim: true
    },
    landmark: {
        type: String,
        default: "",
        trim: true
    },
    city: {
        type: String,
        required: true,
        trim: true
    },
    state: {
        type: String,
        required: true,
        trim: true
    },
    postalCode: {
        type: String,
        required: true,
        trim: true
    },
    country: {
        type: String,
        default: "India"
    }
}, { _id: false });

// Main order schema
const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    orderNumber: {
        type: String,
        required: true,
        unique: true
    },

    // Duplicate checkout protection
    idempotencyKey: {
        type: String,
        trim: true,
        maxlength: 100,
        select: false
    },

    items: {
        type: [orderItemSchema],
        required: true,
        validate: {
            validator: items => items.length > 0,
            message: "Order must contain at least one product"
        }
    },

    shippingAddress: {
        type: shippingAddressSchema,
        required: true
    },

    paymentMethod: {
        type: String,
        enum: ["COD", "DEMO_ONLINE"],
        default: "COD"
    },

    paymentStatus: {
        type: String,
        enum: [
            "Pending",
            "Paid",
            "Failed",
            "Refunded"
        ],
        default: "Pending"
    },

    itemsPrice: {
        type: Number,
        required: true,
        min: 0
    },

    shippingPrice: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },

    taxPrice: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },

    totalPrice: {
        type: Number,
        required: true,
        min: 0
    },

    currency: {
        type: String,
        enum: ["INR"],
        default: "INR"
    },

    orderStatus: {
        type: String,
        enum: [
            "Pending",
            "Confirmed",
            "Processing",
            "Shipped",
            "Out for Delivery",
            "Delivered",
            "Cancelled"
        ],
        default: "Pending",
        index: true
    },

    trackingNumber: {
        type: String,
        default: ""
    },

    paidAt: {
        type: Date,
        default: null
    },

    shippedAt: {
        type: Date,
        default: null
    },

    deliveredAt: {
        type: Date,
        default: null
    },

    cancelledAt: {
        type: Date,
        default: null
    },

    cancellationReason: {
        type: String,
        default: ""
    }

}, {
    timestamps: true,
    optimisticConcurrency: true
});

// Order history index
orderSchema.index({
    user: 1,
    createdAt: -1
});

// Prevent duplicate checkout keys for the same customer
orderSchema.index(
    {
        user: 1,
        idempotencyKey: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            idempotencyKey: { $type: "string" }
        }
    }
);

module.exports = mongoose.model("Order", orderSchema);
