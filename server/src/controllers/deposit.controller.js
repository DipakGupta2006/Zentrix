import depositRequestModel from "../models/depositRequest.model.js";
import accountModel from "../models/account.models.js";
import transactionModel from "../models/transaction.models.js";
import ledgerModel from "../models/ledger.model.js";
import userModel from "../models/user.models.js";
import emailServices from "../services/email.services.js";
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

        emailServices
            .sendDepositRequestEmail(
                user.email,
                user.name,
                amount,
                trimmedAccountId,
                deposit._id,
                isAccountExist.currency
            )
            .catch((err) => console.error("Deposit request email failed:", err));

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


const approveDeposit = async (req, res) => {
    let session;

    try {
        const admin = req.user;

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { depositId } = req.params;
        const trimmedDepositId = depositId?.trim();

        const isValidObjectId =
            Boolean(trimmedDepositId) &&
            mongoose.Types.ObjectId.isValid(trimmedDepositId) &&
            /^[0-9a-fA-F]{24}$/.test(trimmedDepositId);

        if (!isValidObjectId) {
            return res.status(400).json({
                success: false,
                message: "Invalid deposit request ID",
            });
        }

        session = await mongoose.startSession();
        session.startTransaction();

        const deposit = await depositRequestModel.findOneAndUpdate(
            {
                _id: trimmedDepositId,
                status: "PENDING",
            },
            {
                $set: {
                    status: "APPROVED",
                    reviewedBy: admin._id,
                    reviewedAt: new Date(),
                },
            },
            {
                session,
                returnDocument: "after",
            }
        );

        if (!deposit) {
            const existingDeposit = await depositRequestModel
                .findById(trimmedDepositId)
                .session(session);
            await session.abortTransaction();

            if (!existingDeposit) {
                return res.status(404).json({
                    success: false,
                    message: "Deposit request not found",   
                });
            }

            return res.status(409).json({
                success: false,
                message: `Deposit request is already ${existingDeposit.status}`,
            });
        }

        const userAccount = await accountModel
            .findOne({
                _id: deposit.account,
                isSystemAccount: false,
            })
            .session(session);

        if (!userAccount) {
            await session.abortTransaction();
            return res.status(404).json({
                success: false,
                message: "Target account not found",
            });
        }

        if (userAccount.status !== "ACTIVE") {
            await session.abortTransaction();
            return res.status(400).json({
                success: false,
                message: "Target account must be ACTIVE to approve deposit",
            });
        }

        const reserveAccount = await accountModel
            .findOne({
                isSystemAccount: true,
                currency: userAccount.currency,
                status: "ACTIVE",
            })
            .session(session);

        if (!reserveAccount) {
            await session.abortTransaction();
            return res.status(500).json({
                success: false,
                message: `Bank reserve account not found for ${userAccount.currency}`,
            });
        }

        const [transaction] = await transactionModel.create(
            [
                {
                    fromAccount: reserveAccount._id,
                    toAccount: userAccount._id,
                    amount: deposit.amount,
                    status: "COMPLETED",
                    idempotencyKey: `deposit-${deposit._id}`,
                },
            ],
            { session }
        );

        await ledgerModel.create(
            [
                {
                    account: reserveAccount._id,
                    amount: deposit.amount,
                    transaction: transaction._id,
                    type: "DEBIT",
                },
            ],
            { session }
        );

        await ledgerModel.create(
            [
                {
                    account: userAccount._id,
                    amount: deposit.amount,
                    transaction: transaction._id,
                    type: "CREDIT",
                },
            ],
            { session }
        );

        await session.commitTransaction();

        // Notify deposit owner (req.user is ADMIN, not the customer)
        userModel
            .findById(deposit.user)
            .select("name email")
            .then((depositOwner) => {
                if (!depositOwner) return null;
                return emailServices.sendDepositApprovedEmail(
                    depositOwner.email,
                    depositOwner.name,
                    deposit.amount,
                    userAccount._id,
                    deposit._id,
                    transaction._id,
                    userAccount.currency
                );
            })
            .catch((err) => console.error("Deposit approval email failed:", err));

        return res.status(200).json({
            success: true,
            message: "Deposit request approved successfully",
            deposit: formatDeposit(deposit),
            transaction: {
                id: transaction._id,
                fromAccount: transaction.fromAccount,
                toAccount: transaction.toAccount,
                amount: transaction.amount,
                status: transaction.status,
                idempotencyKey: transaction.idempotencyKey,
                createdAt: transaction.createdAt,
            },
        });
    } catch (error) {
        if (session?.inTransaction()) {
            await session.abortTransaction();
        }

        console.error("Approve deposit error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This deposit request has already been processed",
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
    } finally {
        if (session) {
            await session.endSession();
        }
    }
};



const rejectDeposit = async (req, res) => {
    try {
        const admin = req.user;

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { depositId } = req.params;
        const trimmedDepositId = depositId?.trim();

        const isValidObjectId =
            Boolean(trimmedDepositId) &&
            mongoose.Types.ObjectId.isValid(trimmedDepositId) &&
            /^[0-9a-fA-F]{24}$/.test(trimmedDepositId);

        if (!isValidObjectId) {
            return res.status(400).json({
                success: false,
                message: "Invalid deposit request ID",
            });
        }

        const { adminReason } = req.body ?? {};

        if (adminReason !== undefined && typeof adminReason !== "string") {
            return res.status(400).json({
                success: false,
                message: "adminReason must be a valid text value",
            });
        }

        const trimmedReason = adminReason ? adminReason.trim() : "";

        if (trimmedReason.length > 200) {
            return res.status(400).json({
                success: false,
                message: "adminReason cannot exceed 200 characters",
            });
        }

        const deposit = await depositRequestModel.findOneAndUpdate(
            {
                _id: trimmedDepositId,
                status: "PENDING",
            },
            {
                $set: {
                    status: "REJECTED",
                    adminReason: trimmedReason,
                    reviewedBy: admin._id,
                    reviewedAt: new Date(),
                },
            },
            { returnDocument: "after" }
        );

        if (!deposit) {
            const existingDeposit = await depositRequestModel.findById(trimmedDepositId);

            if (!existingDeposit) {
                return res.status(404).json({
                    success: false,
                    message: "Deposit request not found",
                });
            }

            return res.status(409).json({
                success: false,
                message: `Deposit request is already ${existingDeposit.status}`,
            });
        }

        // Notify deposit owner (req.user is ADMIN, not the customer)
        Promise.all([
            userModel.findById(deposit.user).select("name email"),
            accountModel.findById(deposit.account).select("currency"),
        ])
            .then(([depositOwner, targetAccount]) => {
                if (!depositOwner) return null;
                return emailServices.sendDepositRejectedEmail(
                    depositOwner.email,
                    depositOwner.name,
                    deposit.amount,
                    deposit.account,
                    deposit._id,
                    deposit.adminReason,
                    targetAccount?.currency || "INR"
                );
            })
            .catch((err) => console.error("Deposit rejection email failed:", err));

        return res.status(200).json({
            success: true,
            message: "Deposit request rejected",
            deposit: formatDeposit(deposit),
        });
    } catch (error) {
        console.error("Reject deposit error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};





export default { createDepositRequest, getMyDeposits, getAllDeposits, approveDeposit, rejectDeposit };