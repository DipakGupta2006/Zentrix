import config from "../config/config.js";
import jwt from "jsonwebtoken";
import userModel from "../models/user.models.js";



const protect = (async (req, res, next) => {

    try {

        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authorization token is required"
            })
        }

        const token = authHeader.split(" ")[1]

        const decoded = jwt.verify(token, config.ACCESS_TOKEN_SECRET)

        const user = await userModel.findById(decoded.id).select("-password -refreshToken")

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            })
        }

        req.user = user
        next()

    }
    catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or Expired token"
        })
    }

})


const authorizeRoles = (...roles) => {

    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access Denied"
            })
        }
        next()
    }

}


export default { protect, authorizeRoles }