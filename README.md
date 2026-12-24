# ZENTRIX — Next-Gen Banking Ecosystem

**ZENTRIX** is a full-stack **MERN** banking platform built around a **double-entry immutable ledger**, **Role-Based Access Control (`USER` / `ADMIN`)**, a **Maker-Checker deposit approval workflow**, atomic **MongoDB ACID transactions**, **idempotency protection**, and **Brevo** transactional email notifications.

> **Status:** In active development (fresh full-stack rebuild with React frontend, Node.js/Express backend, `USER`/`ADMIN` roles, and Brevo emails).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React (User Dashboard + Admin Approval Panel) |
| **Backend** | Node.js (ES Modules), Express 5 |
| **Database** | MongoDB Atlas + Mongoose 9 (replica set for ACID transactions) |
| **Auth & Security** | JWT (Access + Refresh Token Rotation via HttpOnly cookies), `bcryptjs`, `cookie-parser` |
| **Email Service** | Brevo (transactional emails with HTML escaping) |
| **Config** | `dotenv` |

---

## Key Features

### Authentication & Role-Based Access Control (RBAC)
- Registration (`role` always defaults to `"USER"` — nobody can self-register as `"ADMIN"`).
- Login issuing a short-lived **access token** (JSON) and a long-lived **refresh token** (HttpOnly cookie, rotated and stored in MongoDB with `select: false`).
- `/refresh` token rotation, `/logout` cleanup, and `/me` protected profile endpoint.
- Middleware guards:
  - `protect` — verifies Bearer JWT and attaches `req.user`.
  - `authorizeRoles("ADMIN")` — restricts admin endpoints to administrators only.

### Maker-Checker Deposit Workflow (`USER` → `ADMIN`)
Users cannot arbitrarily modify their own balance. Adding money follows a real banking **Maker-Checker** approval flow:
1. **User (`USER`):** Submits an *"Add Money"* request from the React dashboard → creates a `DepositRequest` with status `PENDING` (no balance change yet).
2. **Admin (`ADMIN`):** Reviews pending requests in the Admin Approval Panel:
   - **Approve:** Atomically transitions `PENDING` → `APPROVED` inside a MongoDB ACID session (prevents double-approval), creates a `COMPLETED` transaction, posts paired ledger entries (**Bank Reserve `DEBIT`** + **User Account `CREDIT`**), and sends a Brevo approval email.
   - **Reject:** Atomically transitions `PENDING` → `REJECTED` with a rejection reason (no ledger entries created) and sends a Brevo rejection email.

### Double-Entry Immutable Ledger
- **Derived Balance:** Balance is never stored as a mutable field — it is calculated on demand from ledger entries via MongoDB aggregation (`total CREDIT - total DEBIT`).
- **Append-Only Ledger:** All fields are marked `immutable: true`, and Mongoose `pre` hooks block update, replace, delete, and non-new `save` operations. Corrections use `REVERSED` transactions with opposite ledger entries.
- **Balanced System:** Every money movement writes two entries (`1 DEBIT` + `1 CREDIT`) inside a single ACID transaction.

### User-to-User Transfers & Idempotency
- Strict validation: 24-hex ObjectId checks, positive finite amount, same-account prevention, ownership verification (`403`), `ACTIVE` status check, and same-currency enforcement.
- **Idempotency protection:** Handles `PENDING`, `COMPLETED`, `FAILED`, and `REVERSED` states, blocks payload mismatch reuse, and prevents race-condition double-charges via a unique `idempotencyKey` index (`11000`).
- **Atomic ACID Sessions:** Uses `startSession()`, `startTransaction()`, `commitTransaction()`, `abortTransaction()` on error, and `endSession()` in `finally`.

### Transactional Emails (Brevo)
- Non-blocking (fire-and-forget) email notifications with `escapeHtml` sanitization against HTML injection:
  - Welcome email on registration
  - Deposit approved / rejected emails
  - Transaction success / failure emails *(failure emails fire only when a real DB transaction started and aborted)*

### React Frontend
- **Auth Pages:** Register & Login with role-based redirect (`USER` vs `ADMIN`).
- **User Dashboard:** View accounts & live ledger balance, submit *"Add Money"* requests, transfer funds with generated `idempotencyKey`, and view deposit & transaction history.
- **Admin Dashboard:** View pending/processed deposit requests and approve or reject with an optional reason.

---

## Project Structure

```text
ZENTRIX/
├── client/                                # React frontend
│   └── src/
│       ├── api/                           # Axios client + token refresh interceptor
│       ├── components/                    # Reusable UI & protected/role route guards
│       ├── pages/
│       │   ├── auth/                      # Login, Register
│       │   ├── user/                      # Dashboard, Accounts, Add Money, Transfer, History
│       │   └── admin/                     # Pending Deposit Requests (Approve / Reject)
│       └── App.jsx
│
├── server/                                # Node.js + Express 5 + MongoDB backend
│   ├── server.js                          # Entry point (config, DB connect, start server)
│   ├── seed.js                            # One-time seed: ADMIN user + Bank Reserve account
│   ├── package.json
│   └── src/
│       ├── app.js                         # Express app, middleware, and route mounting
│       ├── config/
│       │   ├── config.js                  # Env loading & startup validation
│       │   └── db.js                      # MongoDB Atlas connection helper
│       ├── controllers/
│       │   ├── auth.controller.js         # register, login, refresh, logout, getMe
│       │   ├── account.controller.js      # createAccount, getMyAccounts, getAccountBalance
│       │   ├── deposit.controller.js      # createRequest, list, approve, reject
│       │   └── transaction.controller.js  # createTransaction, getMyTransactions
│       ├── middlewares/
│       │   └── auth.middleware.js         # protect & authorizeRoles
│       ├── models/
│       │   ├── user.models.js             # User schema (with role: USER | ADMIN)
│       │   ├── account.models.js          # Account schema (isSystemAccount, getBalance())
│       │   ├── depositRequest.model.js    # Add-money approval request schema
│       │   ├── transaction.models.js      # Transaction schema (unique idempotencyKey)
│       │   └── ledger.model.js            # Immutable append-only ledger + pre hooks
│       ├── routes/
│       │   ├── auth.routes.js             # /api/auth/*
│       │   ├── account.routes.js          # /api/accounts/*
│       │   ├── deposit.routes.js          # /api/deposits/*
│       │   └── transaction.routes.js      # /api/transactions/*
│       ├── services/
│       │   └── email.services.js          # Brevo transactional email service
│       └── utils/
│           └── token.js                   # Access & refresh JWT helpers
│
└── README.md
```

---

## Planned API Endpoints

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account |
| `POST` | `/api/auth/login` | Public | Login, receive `accessToken` + `refreshToken` cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue a new `accessToken` |
| `POST` | `/api/auth/logout` | Cookie | Clear refresh token in DB and cookie |
| `GET` | `/api/auth/me` | `USER` / `ADMIN` | Fetch logged-in user profile & role |

### Accounts (`/api/accounts`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/accounts` | `USER` | Create a bank account (`INR`, `USD`, `EUR`, `GBP`) |
| `GET` | `/api/accounts` | `USER` | List logged-in user's accounts |
| `GET` | `/api/accounts/:accountId/balance` | `USER` | Get live ledger-derived account balance |

### Deposits — Maker-Checker (`/api/deposits`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/deposits` | `USER` | Submit an *"Add Money"* request (`PENDING`) |
| `GET` | `/api/deposits/me` | `USER` | View logged-in user's deposit requests |
| `GET` | `/api/deposits/admin` | `ADMIN` | List all deposit requests (filter by `?status=`) |
| `PATCH` | `/api/deposits/admin/:id/approve` | `ADMIN` | Approve request (atomic Bank Reserve → User ledger transfer) |
| `PATCH` | `/api/deposits/admin/:id/reject` | `ADMIN` | Reject request with a reason |

### Transactions (`/api/transactions`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/transactions` | `USER` | Transfer funds (`fromAccount`, `toAccount`, `amount`, `idempotencyKey`) |
| `GET` | `/api/transactions/me` | `USER` | View logged-in user's transaction history |

> Protected endpoints require `Authorization: Bearer <accessToken>`. All responses follow `{ success: boolean, message: string, ... }`.

---

## Environment Variables

### Backend (`server/.env`)

```env
MONGO_URI=your_mongodb_atlas_connection_string
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# Brevo Email Service
BREVO_API_KEY=your_brevo_api_key
SENDER_EMAIL=noreply@yourdomain.com
SENDER_NAME=ZENTRIX

# Initial Admin Seed (used once by seed.js)
ADMIN_NAME=Bank Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_strong_admin_password
```

### Frontend (`client/.env`)

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

---

## Getting Started

### 1. Backend Setup

```bash
cd server
npm install
node seed.js    # one-time: creates ADMIN user & Bank Reserve system account
npm run dev
```

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```

> **Note:** Multi-document ACID transactions require a MongoDB replica set (MongoDB Atlas provides this out of the box).

---

## Roadmap

- [ ] Project bootstrap, config validation, and MongoDB connection
- [ ] JWT Auth (`register`, `login`, `refresh`, `logout`, `me`) + `USER` / `ADMIN` roles
- [ ] Brevo transactional email service
- [ ] Account model (`isSystemAccount`, `getBalance()`), creation & balance endpoints
- [ ] Transaction & immutable double-entry Ledger models
- [ ] One-time `seed.js` script (Admin user + Bank Reserve account)
- [ ] Deposit request & Admin approve/reject Maker-Checker workflow
- [ ] Atomic user-to-user transfers & transaction history
- [ ] React User Dashboard & Admin Approval Panel
- [ ] Deployment
