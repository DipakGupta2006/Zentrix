import express from "express"
import depositController from "../controllers/deposit.controller.js"
import authMiddleware from "../middlewares/auth.middleware.js"
const router = express.Router()



router.post("/", authMiddleware.protect, authMiddleware.authorizeRoles("USER"), depositController.createDepositRequest)
router.get("/me", authMiddleware.protect, authMiddleware.authorizeRoles("USER"), depositController.getMyDeposits)


router.get("/admin", authMiddleware.protect, authMiddleware.authorizeRoles("ADMIN"), depositController.getAllDeposits)

router.patch("/admin/:depositId/approve", authMiddleware.protect, authMiddleware.authorizeRoles("ADMIN"), depositController.approveDeposit)

router.patch("/admin/:depositId/reject", authMiddleware.protect, authMiddleware.authorizeRoles("ADMIN"), depositController.rejectDeposit)


export default router