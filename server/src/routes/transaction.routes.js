import express from "express"
import transactionController from "../controllers/transaction.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"

const router = express.Router()


router.post("/", authMiddleware.protect, authMiddleware.authorizeRoles("USER"), transactionController.createTransaction)

router.get("/me", authMiddleware.protect, authMiddleware.authorizeRoles("USER"), transactionController.getMyTransactions)


export default router