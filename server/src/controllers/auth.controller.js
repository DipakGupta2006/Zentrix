import userModel from "../models/user.models.js";
import config from "../config/config.js";
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import generateTokenUtils from "../utils/token.js"
import emailServices from "../services/email.services.js";


const isProduction = config.NODE_ENV === "production"

const cookieBase = {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
}


const registerUser = async (req, res) => {

    try {
        const { email, name, password, confirmPassword } = req.body ?? {};

        if (!email || !name || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        if (
            typeof email !== "string" ||
            typeof name !== "string" ||
            typeof password !== "string" ||
            typeof confirmPassword !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields must be valid text values",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const trimmedName = name.trim();

        if (!normalizedEmail || !trimmedName) {
            return res.status(400).json({
                success: false,
                message: "Email and name cannot be empty",
            });
        }

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address",
            });
        }

        const nameRegex = /^[a-zA-Z\s'.-]+$/;
        if (
            trimmedName.length < 2 ||
            trimmedName.length > 50 ||
            !nameRegex.test(trimmedName)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Name must be 2-50 characters and contain only letters, spaces, apostrophes, dots, and hyphens",
            });
        }

        const passwordRegex =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&)",
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match",
            });
        }


        const isUserAlreadyExist = await userModel.findOne({
            email: normalizedEmail
        })

        if (isUserAlreadyExist) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        const hashPassword = await bcrypt.hash(password, 10)

        const user = await userModel.create({
            email: normalizedEmail,
            name: trimmedName,
            password: hashPassword,
        })


        // Bina await ke: response fast milega, email background mein jayega
        emailServices.sendRegistrationEmail(user.email, user.name).catch((err) => console.error("Registration email failed:", err));
        
        
        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                createdAt: user.createdAt,
            },
        });


    } catch (error) {
        console.error("Register user error:", error);

        if (error.name === "ValidationError") {
            const message = Object.values(error.errors)
                .map((err) => err.message)
                .join(", ");
            return res.status(400).json({
                success: false,
                message,
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }

}


const loginUser = async (req, res) => {

    try {
        const { email, password } = req.body ?? {};

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Email and password must be valid text values",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) {
            return res.status(400).json({
                success: false,
                message: "Email cannot be empty",
            });
        }

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address",
            });
        }


        const user = await userModel.findOne({ email: normalizedEmail }).select("+password")

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isPasswordMatch = await bcrypt.compare(password, user.password)

        if (!isPasswordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            })
        }

        const accessToken = generateTokenUtils.generateAccessToken(user._id)
        const refreshToken = generateTokenUtils.generateRefreshToken(user._id)

        user.refreshToken = refreshToken
        await user.save()

        res.cookie("refreshToken", refreshToken, {
            ...cookieBase,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        })

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
            accessToken
        })

    } catch (error) {
        console.error("Login user error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }

}


const refreshToken = async (req, res) => {
    try {
        const token = req.cookies?.refreshToken;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Refresh token missing",
            });
        }

        const decoded = jwt.verify(token, config.REFRESH_TOKEN_SECRET);

        const user = await userModel.findById(decoded.id).select("+refreshToken");

        if (!user || user.refreshToken !== token) {
            return res.status(403).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        const accessToken = generateTokenUtils.generateAccessToken(user._id);
        const newRefreshToken = generateTokenUtils.generateRefreshToken(user._id);

        user.refreshToken = newRefreshToken;
        await user.save();

        res.cookie("refreshToken", newRefreshToken, {
            ...cookieBase,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json({
            success: true,
            message: "Token refreshed successfully",
            accessToken,
        });

    } catch (error) {
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(403).json({
                success: false,
                message: "Invalid refresh token",
            });
        }

        console.error("Refresh token error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


const logoutUser = (async (req, res) => {

    try {

        const token = req.cookies.refreshToken

        if (token) {
            await userModel.updateOne(
                {
                    refreshToken: token
                },
                {
                    refreshToken: ""
                }
            )
        }

        res.clearCookie("refreshToken", cookieBase)
        return res.status(200).json({
            success: true,
            message: "Logout Successfully"
        })

    }
    catch (error) {
        console.error("Logout error ", error.message);
        return res.status(500).json({ success: false, message: "Server error" })
    }

})



const getMe = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            user: req.user,
        });
    } catch (error) {
        console.error("Error fetching profile:", error);
        return res.status(500).json({
            success: false,
            message: "Error fetching profile",
        });
    }
};


export default { registerUser, loginUser, getMe, refreshToken, logoutUser }