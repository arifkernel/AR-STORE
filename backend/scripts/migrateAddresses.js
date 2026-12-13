
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({
    path: path.join(__dirname, "../.env")
});

const connectDB = require("../config/db");
const User = require("../models/User");
const Address = require("../models/Address");

const applyChanges = process.argv.includes("--apply");

// ========================================
// MIGRATE CUSTOMER ADDRESSES
// ========================================

const migrateAddresses = async () => {
    try {
        await connectDB();

        console.log("\n====================================");
        console.log("AR STORE — Address Migration");
        console.log("====================================");

        console.log(
            "Mode:",
            applyChanges ? "APPLY CHANGES" : "PREVIEW ONLY"
        );

        await Address.init();

        const totalUsers = await User.countDocuments();
        const totalAddresses = await Address.countDocuments();

        let updatedUsers = 0;
        let unchangedUsers = 0;
        let processedUsers = 0;

        console.log(`Total users: ${totalUsers}`);
        console.log(`Total addresses: ${totalAddresses}`);

        // Process each user individually
        const users = User.find()
            .select("_id defaultAddress")
            .cursor();

        for await (const user of users) {
            processedUsers++;

            const addresses = await Address.find({
                user: user._id
            })
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .select("_id isDefault");

            let selectedAddress = null;

            // Preserve valid existing default reference
            if (user.defaultAddress) {
                selectedAddress = addresses.find(
                    address =>
                        address._id.equals(
                            user.defaultAddress
                        )
                ) || null;
            }

            // Preserve legacy default address
            if (!selectedAddress) {
                selectedAddress = addresses.find(
                    address => address.isDefault === true
                ) || null;
            }

            // Otherwise select most recent address
            if (!selectedAddress && addresses.length > 0) {
                selectedAddress = addresses[0];
            }

            const newDefault = selectedAddress
                ? selectedAddress._id
                : null;

            const currentDefault =
                user.defaultAddress?.toString() || null;

            const nextDefault =
                newDefault?.toString() || null;

            if (currentDefault === nextDefault) {
                unchangedUsers++;
                continue;
            }

            if (applyChanges) {
                await User.updateOne(
                    {
                        _id: user._id
                    },
                    {
                        $set: {
                            defaultAddress: newDefault
                        },
                        $inc: {
                            addressVersion: 1,
                            __v: 1
                        }
                    },
                    {
                        timestamps: false
                    }
                );
            }

            updatedUsers++;
        }

        // ========================================
        // FIND OBSOLETE UNIQUE INDEX
        // ========================================

        const indexes = await Address.collection.indexes();

        const obsoleteIndexes = indexes.filter(index => {
            return (
                index.unique === true &&
                Object.keys(index.key).length === 2 &&
                index.key.user === 1 &&
                index.key.isDefault === 1 &&
                index.partialFilterExpression
                    ?.isDefault === true
            );
        });

        let removedIndexes = 0;
        let clearedLegacyFields = 0;

        // ========================================
        // CLEAN UP LEGACY DATABASE STRUCTURE
        // ========================================

        if (applyChanges) {
            for (const index of obsoleteIndexes) {
                await Address.collection.dropIndex(
                    index.name
                );

                removedIndexes++;

                console.log(
                    `Removed obsolete index: ${index.name}`
                );
            }

            // Clear legacy flags only after migration
            const cleanup =
                await Address.collection.updateMany(
                    {
                        isDefault: {
                            $exists: true
                        }
                    },
                    {
                        $unset: {
                            isDefault: ""
                        },
                        $inc: {
                            __v: 1
                        }
                    }
                );

            clearedLegacyFields = cleanup.modifiedCount;
        }

        // ========================================
        // MIGRATION SUMMARY
        // ========================================

        const finalAddressCount =
            await Address.countDocuments();

        console.log("\n====================================");
        console.log("MIGRATION SUMMARY");
        console.log("====================================");

        console.log(
            `Users processed: ${processedUsers}`
        );

        console.log(
            `${applyChanges ? "Updated" : "Would update"} users: ${updatedUsers}`
        );

        console.log(
            `Unchanged users: ${unchangedUsers}`
        );

        console.log(
            `Obsolete indexes found: ${obsoleteIndexes.length}`
        );

        console.log(
            `Indexes removed: ${removedIndexes}`
        );

        console.log(
            `Legacy fields cleared: ${clearedLegacyFields}`
        );

        console.log(
            `Addresses before: ${totalAddresses}`
        );

        console.log(
            `Addresses after: ${finalAddressCount}`
        );

        if (totalAddresses !== finalAddressCount) {
            throw new Error(
                "Unexpected address count change"
            );
        }

        if (applyChanges) {
            console.log(
                "\nAddress migration completed successfully!"
            );
        } else {
            console.log(
                "\nPreview completed. Migration changes were not applied."
            );

            console.log(
                "Run with --apply to perform the migration."
            );
        }

    } catch (error) {
        console.error(
            "\nMigration failed:",
            error.message
        );

        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();

        console.log("Database connection closed.");
    }
};

migrateAddresses();
