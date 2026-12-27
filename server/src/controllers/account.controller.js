import accountModel from "../models/account.models.js";
import emailServices from "../services/email.services.js";
import mongoose from "mongoose";


const createAccount = async (req, res) => {
    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { currency } = req.body ?? {};

        if (currency !== undefined && typeof currency !== "string") {
            return res.status(400).json({
                success: false,
                message: "Currency must be a valid text value",
            });
        }

        const account = await accountModel.create({
            user: user._id,
            isSystemAccount: false,
            ...(currency !== undefined && { currency }),
        });

        emailServices
            .sendAccountCreatedEmail(
                user.email,
                user.name,
                account._id,
                account.currency
            )
            .catch((err) => console.error("Account creation email failed:", err));

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            account: {
                id: account._id,
                user: account.user,
                status: account.status,
                currency: account.currency,
                createdAt: account.createdAt,
            },
        });
    } catch (error) {
        console.error("Create account error:", error);

        if (error.name === "ValidationError") {
            const message = Object.values(error.errors)
                .map((err) => err.message)
                .join(", ");
            return res.status(400).json({
                success: false,
                message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


const getMyAccounts = async (req, res) => {

    try {

        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const accounts = await accountModel
            .find({
                user: user._id,
                isSystemAccount: false,
            })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Accounts fetched successfully",
            accounts: accounts.map((account) => ({
                id: account._id,
                user: account.user,
                status: account.status,
                currency: account.currency,
                createdAt: account.createdAt,
            })),
        });

    } catch (error) {
        console.error("Get my accounts error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};



const getAccountBalance = async (req, res) => {

    try {

        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { accountId } = req.params

        const trimmedAccountId = accountId?.trim()

        const isValidObjectId = Boolean(trimmedAccountId) && mongoose.Types.ObjectId.isValid(trimmedAccountId) && /^[0-9a-fA-F]{24}$/.test(trimmedAccountId)

        if (!isValidObjectId) {
            return res.status(400).json({
                success: false,
                message: "Invalid account ID",
            });
        }

        const account = await accountModel.findOne({
            _id: trimmedAccountId,
            isSystemAccount: false,
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Account not found",
            });
        }

        // Security (IDOR prevention) (sirf account owner hi apna balance dekh sakta hai)
        if (account.user.toString() !== user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this account balance",
            });
        }
        const balance = await account.getBalance();

        return res.status(200).json({
            success: true,
            message: "Account balance fetched successfully",
            accountId: account._id,
            currency: account.currency,
            status: account.status,
            balance,
        });

    } catch (error) {
        console.error("Get account balance error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}




export default { createAccount, getMyAccounts, getAccountBalance }