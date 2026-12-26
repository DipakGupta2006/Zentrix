import depositRequestModel from "../models/depositRequest.model.js";
import accountModel from "../models/account.models.js";
import mongoose from "mongoose";

const MAX_DEPOSIT_AMOUNT = 100000;

const VALID_DEPOSIT_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

const formatDeposit = (deposit) => ({
    id: deposit._id,
    user: deposit.user,
    account: deposit.account,
    amount: deposit.amount,
    status: deposit.status,
    userNote: deposit.userNote,
    adminReason: deposit.adminReason,
    reviewedBy: deposit.reviewedBy,
    reviewedAt: deposit.reviewedAt,
    idempotencyKey: deposit.idempotencyKey,
    createdAt: deposit.createdAt,
});


const createDepositRequest = async (req, res) => {
    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { account, amount, userNote, idempotencyKey } = req.body ?? {};

        if (!account || !idempotencyKey || amount === undefined || amount === null) {
            return res.status(400).json({
                success: false,
                message: "account, amount, and idempotencyKey are required",
            });
        }

        if (typeof account !== "string" || typeof idempotencyKey !== "string") {
            return res.status(400).json({
                success: false,
                message: "account and idempotencyKey must be valid text values",
            });
        }

        if (userNote !== undefined && typeof userNote !== "string") {
            return res.status(400).json({
                success: false,
                message: "userNote must be a valid text value",
            });
        }

        const trimmedAccountId = account.trim();
        const trimmedKey = idempotencyKey.trim();
        const trimmedNote = userNote ? userNote.trim() : "";

        if (!trimmedAccountId || !trimmedKey) {
            return res.status(400).json({
                success: false,
                message: "account and idempotencyKey cannot be empty",
            });
        }

        if (trimmedKey.length > 128) {
            return res.status(400).json({
                success: false,
                message: "idempotencyKey cannot exceed 128 characters",
            });
        }

        if (trimmedNote.length > 200) {
            return res.status(400).json({
                success: false,
                message: "userNote cannot exceed 200 characters",
            });
        }

        const isValidObjectId =
            mongoose.Types.ObjectId.isValid(trimmedAccountId) &&
            /^[0-9a-fA-F]{24}$/.test(trimmedAccountId);

        if (!isValidObjectId) {
            return res.status(400).json({
                success: false,
                message: "Invalid account ID",
            });
        }

        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount < 0.01 ||
            amount > MAX_DEPOSIT_AMOUNT
        ) {
            return res.status(400).json({
                success: false,
                message: `Amount must be a valid number between 0.01 and ${MAX_DEPOSIT_AMOUNT}`,
            });
        }

        const isAccountExist = await accountModel.findOne({
            _id: trimmedAccountId,
            isSystemAccount: false,
        });

        if (!isAccountExist) {
            return res.status(404).json({
                success: false,
                message: "Account not found",
            });
        }

        if (isAccountExist.user.toString() !== user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to request a deposit for this account",
            });
        }

        if (isAccountExist.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Deposits can only be requested for an ACTIVE account",
            });
        }

        const existingDeposit = await depositRequestModel.findOne({
            idempotencyKey: trimmedKey,
        });

        if (existingDeposit) {
            if (
                existingDeposit.user.toString() !== user._id.toString() ||
                existingDeposit.account.toString() !== trimmedAccountId ||
                existingDeposit.amount !== amount
            ) {
                return res.status(409).json({
                    success: false,
                    message:
                        "Idempotency key has already been used for a different deposit request",
                });
            }

            return res.status(200).json({
                success: true,
                message: "Deposit request already submitted",
                deposit: formatDeposit(existingDeposit),
            });
        }

        const deposit = await depositRequestModel.create({
            user: user._id,
            account: trimmedAccountId,
            amount,
            status: "PENDING",
            userNote: trimmedNote,
            idempotencyKey: trimmedKey,
        });

        return res.status(201).json({
            success: true,
            message: "Deposit request submitted for admin approval",
            deposit: formatDeposit(deposit),
        });

    } catch (error) {
        console.error("Create deposit request error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Duplicate deposit request detected for this idempotencyKey",
            });
        }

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


const getMyDeposits = async (req, res) => {
    try {

        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const deposits = await depositRequestModel
            .find({ user: user._id })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message:
                deposits.length === 0
                    ? "No deposit requests found yet"
                    : "Deposit requests fetched successfully",
            deposits: deposits.map(formatDeposit),
        });

    } catch (error) {
        console.error("Get my deposits error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};



const getAllDeposits = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = {};

        if (status !== undefined) {
            if (typeof status !== "string") {
                return res.status(400).json({
                    success: false,
                    message: "Invalid status filter",
                });
            }

            const normalizedStatus = status.trim().toUpperCase();

            if (!VALID_DEPOSIT_STATUSES.includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Status must be PENDING, APPROVED, or REJECTED",
                });
            }

            filter.status = normalizedStatus;
        }

        const deposits = await depositRequestModel
            .find(filter)
            .populate("user", "name email")
            .populate("account", "currency status")
            .populate("reviewedBy", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message:
                deposits.length === 0
                    ? "No deposit requests found"
                    : "Deposit requests fetched successfully",
            deposits: deposits.map(formatDeposit),
        });
    } catch (error) {
        console.error("Get all deposits error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};




export default { createDepositRequest, getMyDeposits, getAllDeposits };