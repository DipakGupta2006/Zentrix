import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import config from "./src/config/config.js";
import connectDB from "./src/config/db.js";
import userModel from "./src/models/user.models.js";
import accountModel from "./src/models/account.models.js";

const seed = async () => {
    try {
        if (!config.ADMIN_NAME || !config.ADMIN_EMAIL || !config.ADMIN_PASSWORD) {
            throw new Error(
                "ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be defined in .env"
            );
        }

        await connectDB();

        const adminEmail = config.ADMIN_EMAIL.trim().toLowerCase();

        // 1. Admin user (idempotent check)
        let admin = await userModel.findOne({ email: adminEmail });

        if (!admin) {
            const hashPassword = await bcrypt.hash(config.ADMIN_PASSWORD, 10);
            admin = await userModel.create({
                name: config.ADMIN_NAME.trim(),
                email: adminEmail,
                password: hashPassword,
                role: "ADMIN",
            });
            console.log("Admin user created:", admin.email);
        } else if (admin.role !== "ADMIN") {
            throw new Error(
                `User ${adminEmail} already exists with role "${admin.role}", not "ADMIN"`
            );
        } else {
            console.log("Admin user already exists:", admin.email);
        }

        // 2. Bank Reserve System Account (idempotent check)
        let systemAccount = await accountModel.findOne({
            isSystemAccount: true,
            currency: "INR",
        });

        if (!systemAccount) {
            systemAccount = await accountModel.create({
                user: admin._id,
                status: "ACTIVE",
                currency: "INR",
                isSystemAccount: true,
            });
            console.log("Bank Reserve account created:", systemAccount._id);
        } else {
            console.log("Bank Reserve account already exists:", systemAccount._id);
        }
    } catch (error) {
        console.error("Seed error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seed();