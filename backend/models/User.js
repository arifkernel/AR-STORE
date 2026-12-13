
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100
        },

        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 8,
            select: false
        },

        role: {
            type: String,
            enum: ["customer", "admin"],
            default: "customer"
        },

        avatar: {
            type: String,
            default: ""
        },

        phone: {
            type: String,
            trim: true,
            default: ""
        },

        isActive: {
            type: Boolean,
            default: true
        },

        tokenVersion: {
            type: Number,
            default: 0,
            min: 0,
            select: false
        },

        passwordChangedAt: {
            type: Date,
            default: null,
            select: false
        },

        // Reference to the default delivery address
        defaultAddress: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Address",
            default: null
        },

        // Serialize concurrent address operations
        addressVersion: {
            type: Number,
            default: 0,
            min: 0,
            select: false
        }
    },

    {
        timestamps: true,
        optimisticConcurrency: true,

        toJSON: {
            transform: function (doc, ret) {
                delete ret.password;
                delete ret.tokenVersion;
                delete ret.passwordChangedAt;
                delete ret.addressVersion;
                delete ret.__v;

                return ret;
            }
        }
    }
);

// ========================================
// HASH PASSWORD BEFORE SAVING
// ========================================

userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return;
    }

    if (
        Buffer.byteLength(this.password, "utf8") > 72
    ) {
        throw new Error(
            "Password must not exceed 72 bytes"
        );
    }

    const salt = await bcrypt.genSalt(12);

    this.password = await bcrypt.hash(
        this.password,
        salt
    );

    if (!this.isNew) {
        this.passwordChangedAt = new Date();

        this.tokenVersion =
            (this.tokenVersion || 0) + 1;
    }
});

// ========================================
// VERIFY PASSWORD
// ========================================

userSchema.methods.matchPassword = async function (
    enteredPassword
) {
    if (
        typeof enteredPassword !== "string" ||
        !this.password ||
        Buffer.byteLength(enteredPassword, "utf8") > 72
    ) {
        return false;
    }

    return bcrypt.compare(
        enteredPassword,
        this.password
    );
};

module.exports = mongoose.model(
    "User",
    userSchema
);
