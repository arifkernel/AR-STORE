
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const readline = require("readline");
const { Writable } = require("stream");

dotenv.config({
    path: path.join(__dirname, "../.env")
});

const connectDB = require("../config/db");
const validateEnv = require("../config/validateEnv");
const User = require("../models/User");

// ========================================
// SECURE TERMINAL INPUT
// ========================================

let hideInput = false;

const terminalOutput = new Writable({
    write(chunk, encoding, callback) {
        if (!hideInput) {
            process.stdout.write(chunk, encoding);
        }

        callback();
    }
});

const rl = readline.createInterface({
    input: process.stdin,
    output: terminalOutput,
    terminal: true
});

const ask = (question, secret = false) => {
    return new Promise(resolve => {
        hideInput = false;

        if (secret) {
            process.stdout.write(question);
            hideInput = true;
        }

        rl.question(secret ? "" : question, answer => {
            hideInput = false;

            if (secret) {
                process.stdout.write("\n");
            }

            resolve(answer);
        });
    });
};

rl.on("SIGINT", () => {
    hideInput = false;
    console.log("\nAdmin creation cancelled.");
    rl.close();
    process.exit(130);
});

// ========================================
// VALIDATE ADMIN PASSWORD
// ========================================

const isStrongPassword = password => {
    return (
        typeof password === "string" &&
        password.length >= 12 &&
        Buffer.byteLength(password, "utf8") <= 72 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /\d/.test(password) &&
        /[^a-zA-Z0-9\s]/.test(password)
    );
};

// ========================================
// CREATE ADMIN ACCOUNT
// ========================================

const createAdmin = async () => {
    try {
        validateEnv();

        if (!process.stdin.isTTY) {
            throw new Error(
                "Run this script in an interactive terminal"
            );
        }

        console.log("\n====================================");
        console.log("AR STORE — ADMIN ACCOUNT SETUP");
        console.log("====================================\n");

        const name = (
            await ask("Admin name: ")
        ).trim();

        const email = (
            await ask("Admin email: ")
        ).trim().toLowerCase();

        if (name.length < 2 || name.length > 100) {
            throw new Error("Invalid admin name");
        }

        if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            throw new Error("Invalid email address");
        }

        const password = await ask(
            "Admin password (hidden): ",
            true
        );

        if (!isStrongPassword(password)) {
            throw new Error(
                "Password must contain at least 12 characters, uppercase, lowercase, number and special character, with a maximum of 72 bytes"
            );
        }

        const confirmPassword = await ask(
            "Confirm password (hidden): ",
            true
        );

        if (password !== confirmPassword) {
            throw new Error("Passwords do not match");
        }

        console.log("\nAccount information:");
        console.log(`Name: ${name}`);
        console.log(`Email: ${email}`);
        console.log("Role: admin");

        const confirmation = await ask(
            "\nCreate administrator? (yes/no): "
        );

        if (
            confirmation.trim().toLowerCase() !== "yes"
        ) {
            console.log("Admin creation cancelled.");
            return;
        }

        await connectDB();

        // Ensure the unique email index is ready
        await User.init();

        const existingUser = await User.findOne({
            email
        });

        if (existingUser) {
            throw new Error(
                "An account with this email already exists. No changes were made."
            );
        }

        // Password hashing is handled by User model
        const admin = await User.create({
            name,
            email,
            password,
            role: "admin",
            isActive: true,
            tokenVersion: 0
        });

        console.log("\n====================================");
        console.log("ADMIN CREATED SUCCESSFULLY");
        console.log("====================================");

        console.log(`Admin ID: ${admin._id}`);
        console.log(`Name: ${admin.name}`);
        console.log(`Email: ${admin.email}`);
        console.log(`Role: ${admin.role}`);
        console.log(`Active: ${admin.isActive}`);

        console.log(
            "\nYou can now log in using your admin credentials."
        );

    } catch (error) {
        if (error.code === 11000) {
            console.error(
                "\nAn account with this email already exists."
            );
        } else if (
            error.name === "ValidationError"
        ) {
            console.error(
                "\nAdmin account validation failed."
            );
        } else {
            console.error(
                "\nAdmin creation failed:",
                error.name === "Error"
                    ? error.message
                    : error.name
            );
        }

        process.exitCode = 1;

    } finally {
        rl.close();

        await mongoose.disconnect();

        console.log("\nDatabase connection closed.");
    }
};

createAdmin();
