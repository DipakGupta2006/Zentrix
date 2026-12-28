import express from "express"
import cookieParser from 'cookie-parser';
import authRoutes from "./routes/auth.routes.js"
import accountRoutes from "./routes/account.routes.js"
import depositeRoutes from "./routes/deposit.routes.js"
import transactionRoutes from "./routes/transaction.routes.js"

const app = express()
app.use(cookieParser())
app.use(express.json())

app.use("/api/auth", authRoutes)
app.use("/api/accounts", accountRoutes)
app.use("/api/deposits", depositeRoutes)
app.use("/api/transactions", transactionRoutes)

export default app