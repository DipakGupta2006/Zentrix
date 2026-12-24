import mongoose from "mongoose";


const userSchema = new mongoose.Schema(
    {

        email: {
            type: String,
            unique: true,
            trim: true,
            lowercase: true,
            required: [true, "Email is required"],
            match: [
                /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                "Please enter a valid email address",
            ],
        },


        name: {
            type: String,
            trim: true,
            required: [true, "Name is required"],
            minlength: [2, "Name must be at least 2 characters long"],
            maxlength: [50, "Name cannot exceed 50 characters"],
            match: [
                /^[a-zA-Z\s'.-]+$/,
                "Name can only contain letters, spaces, apostrophes, dots, and hyphens",
            ],
        },

        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: [8, "Password must be at least 8 characters long"],
            select: false,
        },

        role: {
            type: String,
            enum: {
                values: ["USER", "ADMIN"],
                message: "Role must be USER or ADMIN",
            },
            default: "USER",
        },

        refreshToken: {
            type: String,
            default: "",
            select: false,
        }

    },
    {
        timestamps: true
    }
)


const userModel = mongoose.model("user", userSchema)



export default userModel