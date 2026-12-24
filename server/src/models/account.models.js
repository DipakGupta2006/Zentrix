import mongoose from "mongoose";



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
        }

    },

    { timestamps: true }
);

accountSchema.index(
    {
        user: 1,
        status: 1
    }
)



const accountModel = mongoose.model("account", accountSchema)


export default accountModel