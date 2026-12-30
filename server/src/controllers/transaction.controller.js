import transactionModel from "../models/transaction.models.js";
import accountModel from "../models/account.models.js";
import ledgerModel from "../models/ledger.model.js";
import mongoose from "mongoose";
import emailServices from "../services/email.services.js";


const MAX_TXN_RETRIES = 5;

const isTransientTransactionError = (error) =>
    error?.code === 112 ||
    error?.errorLabels?.includes?.("TransientTransactionError") ||
    (typeof error?.hasErrorLabel === "function" &&
        error.hasErrorLabel("TransientTransactionError"));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


const createTransaction = async (req, res) => {

    let session;
    let transactionStarted = false;
    let fromUserAccount;
    let toAccountId;
    let transferAmount;

    try {

        const { fromAccount, toAccount, amount, idempotencyKey } = req.body ?? {};

        if (
            !fromAccount ||
            !toAccount ||
            !idempotencyKey ||
            amount === undefined ||
            amount === null
        ) {
            return res.status(400).json({
                success: false,
                message: "fromAccount, toAccount, amount, and idempotencyKey are required",
            });
        }

        if (
            typeof fromAccount !== "string" ||
            typeof toAccount !== "string" ||
            typeof idempotencyKey !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "fromAccount, toAccount, and idempotencyKey must be strings",
            });
        }

        const fromAccountId = fromAccount.trim();
        toAccountId = toAccount.trim();
        const trimmedKey = idempotencyKey.trim();

        if (!fromAccountId || !toAccountId || !trimmedKey) {
            return res.status(400).json({
                success: false,
                message: "fromAccount, toAccount, and idempotencyKey cannot be empty",
            });
        }

        const isValidObjectId = (id) =>
            mongoose.Types.ObjectId.isValid(id) && /^[0-9a-fA-F]{24}$/.test(id);

        if (!isValidObjectId(fromAccountId) || !isValidObjectId(toAccountId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid fromAccount or toAccount ID",
            });
        }

        if (fromAccountId === toAccountId) {
            return res.status(400).json({
                success: false,
                message: "Cannot transfer money to the same account",
            });
        }

        if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0.01) {
            return res.status(400).json({
                success: false,
                message: "Amount must be a valid number greater than or equal to 0.01",
            });
        }

        transferAmount = amount;

        if (trimmedKey.length > 128) {
            return res.status(400).json({
                success: false,
                message: "idempotencyKey cannot exceed 128 characters",
            });
        }

        fromUserAccount = await accountModel.findOne({ _id: fromAccountId, isSystemAccount: false })

        const toUserAccount = await accountModel.findOne({ _id: toAccountId, isSystemAccount: false })

        if (!fromUserAccount) {
            return res.status(404).json({
                success: false,
                message: "Sender account not found",
            });
        }

        if (!toUserAccount) {
            return res.status(404).json({
                success: false,
                message: "Receiver account not found",
            });
        }

        if (!req.user || fromUserAccount.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to transfer from this account",
            });
        }

        if (fromUserAccount.status !== "ACTIVE" || toUserAccount.status !== "ACTIVE") {
            return res.status(400).json({
                success: false,
                message: "Both sender and receiver accounts must be ACTIVE to process this transaction",
            });
        }

        if (fromUserAccount.currency !== toUserAccount.currency) {
            return res.status(400).json({
                success: false,
                message: "Cross-currency transfers are not supported",
            });
        }


        const isTransactionAlreadyExists = await transactionModel.findOne({ idempotencyKey: trimmedKey })

        if (isTransactionAlreadyExists) {
            // Security: alag user/transaction par same key reuse block karo
            if (
                isTransactionAlreadyExists.fromAccount.toString() !== fromAccountId ||
                isTransactionAlreadyExists.toAccount.toString() !== toAccountId ||
                isTransactionAlreadyExists.amount !== amount
            ) {
                return res.status(409).json({
                    success: false,
                    message: "Idempotency key has already been used for a different transaction",
                });
            }

            const existingTransaction = {
                id: isTransactionAlreadyExists._id,
                fromAccount: isTransactionAlreadyExists.fromAccount,
                toAccount: isTransactionAlreadyExists.toAccount,
                amount: isTransactionAlreadyExists.amount,
                status: isTransactionAlreadyExists.status,
                idempotencyKey: isTransactionAlreadyExists.idempotencyKey,
                createdAt: isTransactionAlreadyExists.createdAt,
            };

            if (isTransactionAlreadyExists.status === "COMPLETED") {
                return res.status(200).json({
                    success: true,
                    message: "Transaction already processed",
                    transaction: existingTransaction,
                });
            }

            if (isTransactionAlreadyExists.status === "PENDING") {
                return res.status(200).json({
                    success: true,
                    message: "Transaction is still processing",
                    transaction: existingTransaction,
                });
            }

            if (isTransactionAlreadyExists.status === "FAILED") {
                return res.status(409).json({
                    success: false,
                    message: "Transaction processing failed, please retry with a new idempotency key",
                    transaction: existingTransaction,
                });
            }

            if (isTransactionAlreadyExists.status === "REVERSED") {
                return res.status(409).json({
                    success: false,
                    message: "Transaction was reversed, please retry with a new idempotency key",
                    transaction: existingTransaction,
                });
            }
        }


        let transaction;

        for (let attempt = 1; attempt <= MAX_TXN_RETRIES; attempt++) {
            transactionStarted = false;
            session = await mongoose.startSession();
            session.startTransaction();

            try {
                // Touch the sender account first so concurrent transfers collide (prevents snapshot write skew)
                const lockResult = await accountModel.updateOne(
                    {
                        _id: fromAccountId,
                        isSystemAccount: false,
                        status: "ACTIVE",
                    },
                    { $inc: { version: 1 } },
                    { session }
                );

                if (lockResult.matchedCount === 0) {
                    await session.abortTransaction();
                    return res.status(400).json({
                        success: false,
                        message: "Sender account is not active or could not be found",
                    });
                }

                const balance = await fromUserAccount.getBalance(session);

                if (balance < amount) {
                    await session.abortTransaction();
                    return res.status(400).json({
                        success: false,
                        message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}`,
                    });
                }

                transactionStarted = true;

                const [createdTransaction] = await transactionModel.create(
                    [
                        {
                            fromAccount: fromAccountId,
                            toAccount: toAccountId,
                            amount,
                            idempotencyKey: trimmedKey,
                            status: "PENDING",
                        },
                    ],
                    { session }
                );

                await ledgerModel.create(
                    [
                        {
                            account: fromAccountId,
                            amount,
                            transaction: createdTransaction._id,
                            type: "DEBIT",
                        },
                    ],
                    { session }
                );

                await ledgerModel.create(
                    [
                        {
                            account: toAccountId,
                            amount,
                            transaction: createdTransaction._id,
                            type: "CREDIT",
                        },
                    ],
                    { session }
                );

                createdTransaction.status = "COMPLETED";
                await createdTransaction.save({ session });

                await session.commitTransaction();
                transactionStarted = false;
                transaction = createdTransaction;
                break;
            } catch (txnError) {
                if (session.inTransaction()) {
                    await session.abortTransaction().catch(() => {});
                }

                if (isTransientTransactionError(txnError)) {
                    await session.endSession();
                    session = null;
                    transactionStarted = false;

                    if (attempt < MAX_TXN_RETRIES) {
                        const backoffMs =
                            30 * attempt + Math.floor(Math.random() * 40);
                        await sleep(backoffMs);
                        continue;
                    }

                    return res.status(409).json({
                        success: false,
                        message:
                            "Another transfer from this account is in progress. Please try again.",
                    });
                }

                throw txnError;
            } finally {
                if (session) {
                    await session.endSession();
                    session = null;
                }
            }
        }

        emailServices
            .sendTransactionEmail(
                req.user.email,
                req.user.name,
                amount,
                toAccountId,
                fromUserAccount.currency
            )
            .catch((err) => console.error("Transaction email failed:", err));

        return res.status(201).json({
            success: true,
            message: "Transaction completed successfully",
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
            await session.abortTransaction()
        }

        console.error("Create transaction error:", error)

        if (transactionStarted && error.code !== 11000 && req.user && fromUserAccount && toAccountId && transferAmount !== undefined
        ) {
            emailServices
                .sendTransactionFailureEmail(
                    req.user.email,
                    req.user.name,
                    transferAmount,
                    toAccountId,
                    fromUserAccount.currency
                )
                .catch((err) => console.error("Transaction failure email failed:", err))
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Duplicate transaction request detected for this idempotencyKey",
            })
        }

        if (error.name === "ValidationError") {
            const message = Object.values(error.errors)
                .map((err) => err.message)
                .join(", ")
            return res.status(400).json({
                success: false,
                message,
            })
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    } finally {
        if (session) {
            await session.endSession()
        }
    }

}


const getMyTransactions = async (req, res) => {

    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const myAccounts = await accountModel
            .find({ user: user._id, isSystemAccount: false })
            .select("_id")

        const myAccountIds = myAccounts.map((acc) => acc._id)

        if (myAccountIds.length === 0) {
            return res.status(200).json({
                success: true,
                message: "No transactions found yet",
                transactions: [],
            })
        }

        const transactions = await transactionModel
            .find({
                $or: [
                    { fromAccount: { $in: myAccountIds } },
                    { toAccount: { $in: myAccountIds } },
                ],
            })
            .sort({ createdAt: -1 })

        return res.status(200).json({
            success: true,
            message:
                transactions.length === 0
                    ? "No transactions found yet"
                    : "Transactions fetched successfully",
            transactions: transactions.map((txn) => ({
                id: txn._id,
                fromAccount: txn.fromAccount,
                toAccount: txn.toAccount,
                amount: txn.amount,
                status: txn.status,
                idempotencyKey: txn.idempotencyKey,
                createdAt: txn.createdAt,
            })),
        })

    } catch (error) {
        console.error("Get my transactions error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
}




export default { createTransaction, getMyTransactions }