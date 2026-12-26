import express from "express"
import cookieParser from 'cookie-parser';
import authRoutes from "./routes/auth.routes.js"
import accountRoutes from "./routes/account.routes.js"

const app = express()
app.use(cookieParser())
app.use(express.json())

app.use("/api/auth", authRoutes)
app.use("/api/accounts", accountRoutes)

export default app