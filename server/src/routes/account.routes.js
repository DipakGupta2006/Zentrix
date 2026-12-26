import express from "express"
import accountController from "../controllers/account.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"

const router = express.Router()



router.post("/create-account", authMiddleware.protect, accountController.createAccount)
router.get("/", authMiddleware.protect, accountController.getMyAccounts)
router.get("/:accountId/balance", authMiddleware.protect, accountController.getAccountBalance)



export default router