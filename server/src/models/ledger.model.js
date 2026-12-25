import mongoose from "mongoose";



const ledgerSchema = new mongoose.Schema(
    {

        account: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "account",
            required: [true, "Ledger must be associated with an account"],
            index: true,
            immutable: true,
        },

        amount: {
            type: Number,
            required: [true, "Amount is required for creating a ledger entry"],
            min: [0.01, "Ledger amount must be greater than 0"],
            immutable: true,
        },

        transaction: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "transaction",
            required: [true, "Ledger must be associated with a transaction"],
            index: true,
            immutable: true,
        },

        type: {
            type: String,
            enum: {
                values: ["DEBIT", "CREDIT"],
                message: "Type must be DEBIT or CREDIT",
            },
            required: [true, "Ledger type is required"],
            immutable: true,
        },

    },
    { timestamps: true }
)


const preventLedgerModification = () => {
    throw new Error("Ledger entries are immutable and cannot be modified or deleted");
};

ledgerSchema.pre("findOneAndUpdate", preventLedgerModification);
ledgerSchema.pre("updateOne", preventLedgerModification);
ledgerSchema.pre("updateMany", preventLedgerModification);
ledgerSchema.pre("replaceOne", preventLedgerModification);
ledgerSchema.pre("findOneAndReplace", preventLedgerModification);
ledgerSchema.pre("deleteOne", preventLedgerModification);
ledgerSchema.pre("deleteMany", preventLedgerModification);
ledgerSchema.pre("findOneAndDelete", preventLedgerModification);

// Existing document ko modify karke doc.save() karne se bhi rokne ke liye
ledgerSchema.pre("save", function () {
    if (!this.isNew) {
        preventLedgerModification();
    }
});


const ledgerModel = mongoose.model("ledger", ledgerSchema)



export default ledgerModel