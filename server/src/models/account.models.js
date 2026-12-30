import mongoose from "mongoose";
import ledgerModel from "./ledger.model.js";


const accountSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: [true, "Account must be associated with a user"],
        },

        status: {
            type: String,
            enum: {
                values: ["ACTIVE", "FROZEN", "CLOSED"],
                message: "Status must be ACTIVE, FROZEN, or CLOSED",
            },
            default: "ACTIVE",
        },

        currency: {
            type: String,
            required: [true, "Currency is required for creating an account"],
            default: "INR",
            uppercase: true,
            trim: true,
            enum: {
                values: ["INR", "USD", "EUR", "GBP"],
                message: "Currency must be INR, USD, EUR, or GBP",
            },
        },

        isSystemAccount: {
            type: Boolean,
            default: false,
            immutable: true,
        },

        version: {
            type: Number,
            default: 0,
        },

    },

    { timestamps: true }
);

accountSchema.index(
    {
        user: 1,
        status: 1
    }
)


accountSchema.methods.getBalance = async function (session = null) {

    const pipeline = [
        { $match: { account: this._id } },

        {
            $group: {
                _id: null,
                totalDebit: {
                    $sum: {
                        $cond: [{ $eq: ["$type", "DEBIT"] }, "$amount", 0],
                    },
                },
                totalCredit: {
                    $sum: {
                        $cond: [{ $eq: ["$type", "CREDIT"] }, "$amount", 0],
                    },
                },
            },
        },
        {
            $project: {
                _id: 0,
                balance: { $subtract: ["$totalCredit", "$totalDebit"] },
            },
        },
    ]

    const aggregateQuery = ledgerModel.aggregate(pipeline);
    if (session) {
        aggregateQuery.session(session);
    }

    const balanceData = await aggregateQuery;

    if (balanceData.length === 0) {
        return 0;
    }

    return balanceData[0].balance;

}



const accountModel = mongoose.model("account", accountSchema)


export default accountModel