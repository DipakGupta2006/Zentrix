import express from "express"
import cors from "cors"
import cookieParser from 'cookie-parser';
import config from "./config/config.js"
import authRoutes from "./routes/auth.routes.js"
import accountRoutes from "./routes/account.routes.js"
import depositeRoutes from "./routes/deposit.routes.js"
import transactionRoutes from "./routes/transaction.routes.js"

const app = express()
app.use(cors({ origin: config.CLIENT_URL, credentials: true }))
app.use(cookieParser())
app.use(express.json())

app.use("/api/auth", authRoutes)
app.use("/api/accounts", accountRoutes)
app.use("/api/deposits", depositeRoutes)
app.use("/api/transactions", transactionRoutes)

export default app