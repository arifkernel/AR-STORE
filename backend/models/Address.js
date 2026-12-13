
const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        label: {
            type: String,
            enum: ["Home", "Work", "Other"],
            default: "Home"
        },

        fullName: {
            type: String,
            required: [true, "Full name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        phone: {
            type: String,
            required: [true, "Phone number is required"],
            trim: true,
            match: [
                /^[6-9]\d{9}$/,
                "Enter a valid Indian mobile number"
            ]
        },

        address: {
            type: String,
            required: [true, "Address is required"],
            trim: true,
            minlength: 5,
            maxlength: 300
        },

        landmark: {
            type: String,
            trim: true,
            maxlength: 150,
            default: ""
        },

        city: {
            type: String,
            required: [true, "City is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        state: {
            type: String,
            required: [true, "State is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        postalCode: {
            type: String,
            required: [true, "PIN code is required"],
            trim: true,
            match: [
                /^[1-9]\d{5}$/,
                "Enter a valid 6-digit PIN code"
            ]
        },

        country: {
            type: String,
            enum: ["India"],
            default: "India"
        }
    },

    {
        timestamps: true,
        optimisticConcurrency: true,

        toJSON: {
            transform: function (doc, ret) {
                delete ret.__v;

                return ret;
            }
        }
    }
);

// ========================================
// DATABASE INDEXES
// ========================================

addressSchema.index({
    user: 1,
    createdAt: -1
});

module.exports = mongoose.model(
    "Address",
    addressSchema
);
