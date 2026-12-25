import mongoose from "mongoose";

const depositRequestSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            required: [true, "Deposit request must be associated with a user"],
            index: true,
        },

        account: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "account",
            required: [true, "Deposit request must be associated with an account"],
        },

        amount: {
            type: Number,
            required: [true, "Deposit amount is required"],
            min: [0.01, "Deposit amount must be greater than 0"],
        },

        status: {
            type: String,
            enum: {
                values: ["PENDING", "APPROVED", "REJECTED"],
                message: "Status must be PENDING, APPROVED, or REJECTED",
            },
            default: "PENDING",
            index: true,
        },

        userNote: {
            type: String,
            trim: true,
            default: "",
        },

        adminReason: {
            type: String,
            trim: true,
            default: "",
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "user",
            default: null,
        },

        reviewedAt: {
            type: Date,
            default: null,
        },

        idempotencyKey: {
            type: String,
            required: [true, "Idempotency key is required"],
            trim: true,
            unique: true,
        },
    },
    { timestamps: true }
);

const depositRequestModel = mongoose.model("depositRequest", depositRequestSchema);

export default depositRequestModel;
