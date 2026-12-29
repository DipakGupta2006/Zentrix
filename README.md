<div align="center">

# ZENTRIX

### Private-Grade Banking Ecosystem Built on an Immutable Double-Entry Ledger

Full-stack **MERN** banking platform engineered with **double-entry immutable accounting**, **Maker-Checker deposit approvals**, **atomic MongoDB ACID transactions**, **idempotency protection**, **JWT + HttpOnly refresh-token rotation**, **Role-Based Access Control (`USER` / `ADMIN`)**, and **Brevo** transactional email alerts.

<br />

![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-0B1F1C?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React_19-047857?style=for-the-badge&logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_8-13312B?style=for-the-badge&logo=vite&logoColor=D4AF6A)
![JWT](https://img.shields.io/badge/JWT_Auth-0B1F1C?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Brevo](https://img.shields.io/badge/Brevo_Emails-0B996E?style=for-the-badge&logo=maildotru&logoColor=white)

<br />

[Live Demo](https://zentrix-roan.vercel.app) •
[What Is ZENTRIX?](#what-is-zentrix) •
[Screenshots](#screenshots) •
[How It Works](#how-it-works) •
[Features](#key-features) •
[Folder Structure](#folder-structure) •
[API Reference](#api-reference) •
[Setup Guide](#getting-started)

</div>

---

## Live Deployment

| Service | Platform | Live URL |
| --- | --- | --- |
| **Frontend (React + Vite)** | Vercel | [zentrix-roan.vercel.app](https://zentrix-roan.vercel.app) |
| **Backend API (Node + Express)** | Render | [zentrix-api-hhda.onrender.com](https://zentrix-api-hhda.onrender.com) |

> *Note: The backend runs on Render's free tier and sleeps after 15 minutes of inactivity. The first request may take ~30–50 seconds to wake up.*

---

## What Is ZENTRIX?

Most beginner banking apps store a number like `balance: 5000` inside a user document and simply run `balance -= 100`. In real banking, that breaks auditability, loses history, and causes bugs when two requests hit the server at the same time.

**ZENTRIX solves this the way real banking cores do:**

- **No editable balance field exists.** Every account balance is calculated live from an append-only ledger (`total CREDIT - total DEBIT`).
- **Every rupee leaves a permanent trail.** Every deposit or transfer creates **two balanced entries** (`1 DEBIT` + `1 CREDIT`) inside one atomic database transaction.
- **Users cannot mint their own money.** Adding money follows a **Maker-Checker** workflow: a user submits a request (`PENDING`), and an `ADMIN` approves or rejects it.
- **Double clicks never double charge.** Every transfer and deposit request carries a unique UUID `idempotencyKey` enforced by MongoDB.
- **Built for clarity & trust.** Features a custom **Swiss Vault** React interface with virtual multi-currency bank cards, accessible forms, responsive tables, and instant email notifications.

---

## Screenshots

### Landing Page (Hero + Live Vault Card Preview)
![ZENTRIX Landing Page](docs/screenshots/landing-desktop.png)

### Authentication (Split Private-Bank Vault Shell)
| Sign In | Create Account (Live Password Rules) |
| --- | --- |
| ![ZENTRIX Sign In](docs/screenshots/login-desktop.png) | ![ZENTRIX Register](docs/screenshots/register-desktop.png) |

<details>
<summary><strong>View Full Landing Page Walkthrough</strong></summary>

![ZENTRIX Full Landing Overview](docs/screenshots/landing-overview.png)

</details>

### User Portal (Personal Vault)
| Dashboard Overview | Multi-Currency Accounts |
| --- | --- |
| ![ZENTRIX User Dashboard](docs/screenshots/dashboard-user.png) | ![ZENTRIX Multi-Currency Accounts](docs/screenshots/accounts-user.png) |

| Add Money (Maker-Checker Request) | Send Money (Atomic ACID Transfer) |
| --- | --- |
| ![ZENTRIX Add Money](docs/screenshots/add-money-user.png) | ![ZENTRIX Send Money](docs/screenshots/transfer-user.png) |

### Transaction History (Immutable Audit Statement)
![ZENTRIX Transaction History](docs/screenshots/transactions-user.png)

### Admin Console (Bank Reserve & Maker-Checker Queue)
| Bank Reserve Overview | Deposit Approval Queue |
| --- | --- |
| ![ZENTRIX Admin Dashboard](docs/screenshots/dashboard-admin.png) | ![ZENTRIX Deposit Approval Queue](docs/screenshots/deposit-requests-admin.png) |

> *Authenticated screenshots use isolated demo fixture data for showcase clarity (no real user records or credentials).*

---

## How It Works

### 1. System Architecture

```mermaid
flowchart LR
    U["User / Admin Browser (React 19 + Vite)"] -->|HTTPS + Bearer JWT + HttpOnly Cookie| API["Express 5 REST API (Node.js)"]
    API -->|Mongoose 9 + ACID Sessions| DB[("MongoDB Atlas Replica Set")]
    API -.->|Non-blocking REST Call| BREVO["Brevo Transactional Email API"]
    BREVO -.->|Alerts & Receipts| INBOX["User Email Inbox"]
```

### 2. Maker-Checker Deposit Workflow (`USER` -> `ADMIN`)

```mermaid
sequenceDiagram
    actor User as Customer (USER)
    participant API as ZENTRIX Server
    participant DB as MongoDB (ACID)
    actor Admin as Bank Admin (ADMIN)
    participant Mail as Brevo Email

    User->>API: POST /api/deposits (amount, account, idempotencyKey)
    API->>DB: Create DepositRequest (status: PENDING)
    API-->>Mail: Send "Deposit Request Received" email
    Admin->>API: PATCH /api/deposits/admin/:depositId/approve
    API->>DB: Start Session -> PENDING to APPROVED (atomic)
    API->>DB: Create Transaction (COMPLETED)
    API->>DB: Insert Ledger DEBIT (Bank Reserve) + CREDIT (User)
    API->>DB: Commit Transaction
    API-->>Mail: Send "Deposit Approved" email
    API-->>User: Live balance reflects credited amount
```

### 3. Atomic Peer-to-Peer Transfer Flow

```mermaid
flowchart LR
    A["POST /api/transactions"] --> B["Validate ObjectIds, Amount, Ownership & Currency"]
    B --> C["Start MongoDB Session"]
    C --> D["account.getBalance(session)"]
    D -->|"Insufficient Balance"| E["Abort Transaction + 400 Error"]
    D -->|"Sufficient Balance"| F["Create Transaction + Paired DEBIT & CREDIT Ledger"]
    F --> G["Commit Session + 201 Receipt"]
    G -.-> H["Brevo Success Email (Non-blocking)"]
    F -->|"DB Error"| I["Abort Transaction + Failure Email"]
```

---

## Key Features

### Security & Authentication
- **JWT Access + Refresh Token Rotation:** Short-lived access token returned in JSON (kept in React memory) paired with a long-lived refresh token stored in an `HttpOnly` cookie and rotated in MongoDB (`select: false`).
- **Role-Based Access Control (RBAC):** Registration always forces `role: "USER"` so nobody can self-promote to `ADMIN`. Protected endpoints enforce `protect` and `authorizeRoles("USER" | "ADMIN")`.
- **IDOR Prevention:** Account balance checks verify that `account.user === req.user._id`. System accounts (`isSystemAccount: true`) are excluded from user-facing queries.
- **Input & Password Security:** `bcryptjs` password hashing, strict regex checks on emails/names/passwords, 24-hex ObjectId validation, and `escapeHtml` sanitization in every email template.

### Core Banking Engine
- **Double-Entry Immutable Ledger:** Every ledger field is `immutable: true`, and Mongoose 9 `pre` hooks block `save` (updates), `updateOne`, `updateMany`, `findOneAndUpdate`, `replaceOne`, `findOneAndReplace`, `deleteOne`, `deleteMany`, and `findOneAndDelete`.
- **Derived Live Balances:** `account.getBalance(session)` aggregates `$match -> $group -> $project` (`totalCredit - totalDebit`) directly from ledger entries.
- **Maker-Checker Deposits:** Capped at `MAX_DEPOSIT_AMOUNT = 100000` per request with atomic `findOneAndUpdate({ _id, status: "PENDING" })` preventing double-approval, and optional `adminReason` on rejections.
- **Idempotent ACID Transfers:** Uses `crypto.randomUUID()` keys with a unique MongoDB index (`11000` duplicate guard), same-account prevention, `ACTIVE` status checks, and same-currency enforcement.
- **Multi-Currency Support:** Create and manage `INR`, `USD`, `EUR`, and `GBP` accounts in one dashboard.

### Transactional Email Alerts (Brevo)
Fire-and-forget (non-blocking) emails sent through the Brevo REST API (`axios`, 10s timeout):
- Welcome email on registration
- Account creation confirmation email
- Deposit request received (`PENDING`) email
- Deposit approved & deposit rejected (with admin reason) emails
- Transfer success & failure emails *(failure emails trigger only when a DB transaction started and aborted)*

### Swiss Vault React UI
- Custom light private-banking design system: warm alabaster paper (`#F4F3EF`), deep obsidian (`#0B1F1C`), sovereign emerald (`#047857`), and burnished brass (`#D4AF6A`).
- Typography: **Plus Jakarta Sans** headings/UI and **JetBrains Mono** (`tabular-nums`) for aligned balances and account IDs.
- **Currency-themed virtual bank cards** (`INR` obsidian, `USD` navy, `EUR` alpine pine, `GBP` burgundy) with EMV chip, contactless icon, and one-click copyable Account ID.
- **Responsive Mobile Navigation:** Compact top header + popover menu + frosted fixed bottom navigation dock on phones (`< 768px`), plus `@container`-query tables that stack into readable cards on narrow screens.
- Accessible native `<dialog>` rejection modal with `@starting-style` transitions, keyboard focus indicators, `forced-colors` support, and `prefers-reduced-motion` handling.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, React Router DOM 7, Axios, Vite 8, Custom CSS (Design Tokens, Container Queries, Popover, `<dialog>`) |
| **Backend** | Node.js (ES Modules), Express 5, Mongoose 9, Axios, `dotenv`, `cors`, `cookie-parser` |
| **Database** | MongoDB Atlas (Replica Set required for multi-document ACID transactions) |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, HttpOnly Cookies, RBAC Middleware |
| **Email Service** | Brevo Transactional Email REST API (`v3/smtp/email`) |
| **Tooling** | ESLint 10, Nodemon, Git & GitHub |

---

## Folder Structure

Every folder and source file in the repository is listed below with its purpose:

```text
ZENTRIX/
├── .gitignore                              # Ignores node_modules, .env, dist, and OS files
├── README.md                               # Project documentation (this file)
├── docs/
│   └── screenshots/                        # Real UI captures used in README
│       ├── landing-desktop.png             # Hero + obsidian card + ledger preview
│       ├── landing-overview.png            # Full landing page walkthrough
│       ├── login-desktop.png               # Split private-bank Sign In screen
│       ├── register-desktop.png            # Split Sign Up screen with password rules
│       ├── dashboard-user.png              # User Dashboard with quick dock & virtual cards
│       ├── accounts-user.png               # Multi-currency account cards & creation form
│       ├── add-money-user.png              # Maker-Checker deposit request page
│       ├── transfer-user.png               # Atomic transfer form & source card preview
│       ├── transactions-user.png           # Audit statement with inflows/outflows & filters
│       ├── dashboard-admin.png             # Admin Bank Reserve overview KPIs
│       └── deposit-requests-admin.png      # Admin Approve/Reject deposit queue
│
├── client/                                 # React 19 + Vite 8 Frontend
│   ├── index.html                          # Entry HTML, Google Fonts, meta theme-color
│   ├── package.json                        # Client dependencies and npm scripts
│   ├── vite.config.js                      # Vite build configuration
│   ├── eslint.config.js                    # ESLint 10 + React Hooks rules
│   ├── public/
│   │   └── favicon.svg                     # Custom obsidian & brass ZENTRIX favicon
│   └── src/
│       ├── main.jsx                        # React root wrapped with BrowserRouter & AuthProvider
│       ├── App.jsx                         # Public, Guest, USER, and ADMIN route definitions
│       ├── index.css                       # Global Swiss Vault CSS tokens, background & a11y rules
│       ├── api/
│       │   └── axiosInstance.js            # Shared Axios client (baseURL + withCredentials)
│       ├── context/
│       │   └── AuthContext.jsx             # Auth state + session restore (/refresh + /me)
│       ├── hooks/
│       │   └── useResponsiveNavbar.js      # ResizeObserver + popover menu overflow handler
│       ├── utils/
│       │   └── format.js                   # Currency, date, shortId, ObjectId & UUID helpers
│       ├── components/
│       │   ├── Icons.jsx                   # Shared geometric SVG icon library
│       │   ├── PublicNavbar.jsx            # Header for Landing, Login, and Register
│       │   ├── AppNavbar.jsx               # Authenticated top header + mobile bottom dock
│       │   └── ProtectedRoute.jsx          # GuestRoute, ProtectedRoute (RBAC) & session loader
│       ├── styles/
│       │   ├── navbar.css                  # Header, popover menu & mobile bottom dock styles
│       │   ├── public.css                  # Landing page, hero card & split auth shell styles
│       │   └── app.css                     # Dashboard, metal cards, forms, tables & dialog styles
│       └── pages/
│           ├── public/
│           │   ├── Landing.jsx             # Marketing overview, vault card, flow & security
│           │   ├── Login.jsx               # Sign-in form with role-based redirect
│           │   └── Register.jsx            # Sign-up form with live password rule chips
│           ├── user/
│           │   ├── UserDashboard.jsx       # Quick dock, KPIs, virtual cards & recent activity
│           │   ├── Accounts.jsx            # Create multi-currency accounts & copy Account IDs
│           │   ├── AddMoney.jsx            # Deposit requests with presets & status table
│           │   ├── Transfer.jsx            # ACID peer transfer form, card preview & receipt
│           │   └── Transactions.jsx        # Full history with inflow/outflow totals & filters
│           └── admin/
│               ├── AdminDashboard.jsx      # Bank Reserve KPI overview & latest pending table
│               └── DepositRequests.jsx     # Approve/Reject queue with native <dialog> modal
│
└── server/                                 # Node.js + Express 5 + Mongoose 9 Backend
    ├── package.json                        # Server dependencies, ES modules & scripts
    ├── server.js                           # Entry point (loads config, connects DB, starts server)
    ├── seed.js                             # One-time idempotent seed (ADMIN + INR Bank Reserve)
    └── src/
        ├── app.js                          # Express setup, CORS, cookies, JSON & route mounting
        ├── config/
        │   ├── config.js                   # Loads & validates required .env variables
        │   └── db.js                       # MongoDB Atlas connection helper
        ├── utils/
        │   └── token.js                    # Access & refresh JWT generation helpers
        ├── middlewares/
        │   └── auth.middleware.js          # protect (JWT verify) & authorizeRoles guard
        ├── services/
        │   └── email.services.js           # Brevo REST email sender + HTML-escaped templates
        ├── models/
        │   ├── user.models.js              # User schema (role: USER | ADMIN, select: false secrets)
        │   ├── account.models.js           # Account schema (isSystemAccount, getBalance(session))
        │   ├── depositRequest.model.js     # Maker-Checker deposit request schema
        │   ├── transaction.models.js       # Transfer/deposit transaction (unique idempotencyKey)
        │   └── ledger.model.js             # Append-only immutable ledger + mutation-blocking hooks
        ├── controllers/
        │   ├── auth.controller.js          # register, login, refresh, logout, getMe
        │   ├── account.controller.js       # createAccount, getMyAccounts, getAccountBalance
        │   ├── deposit.controller.js       # createRequest, myDeposits, allDeposits, approve, reject
        │   └── transaction.controller.js   # createTransaction (ACID), getMyTransactions
        └── routes/
            ├── auth.routes.js              # /api/auth/* routes
            ├── account.routes.js           # /api/accounts/* routes
            ├── deposit.routes.js           # /api/deposits/* routes
            └── transaction.routes.js       # /api/transactions/* routes
```

---

## Database Models Overview

| Model | File | Key Purpose & Guarantees |
| --- | --- | --- |
| **User** | `user.models.js` | Stores `name`, unique lowercase `email`, hashed `password` (`select: false`), `role` (`USER` / `ADMIN`, default `USER`), and `refreshToken` (`select: false`). |
| **Account** | `account.models.js` | Links to `user`, tracks `status` (`ACTIVE` / `FROZEN` / `CLOSED`), `currency` (`INR` / `USD` / `EUR` / `GBP`), immutable `isSystemAccount`, compound index `{ user: 1, status: 1 }`, and `getBalance(session)`. |
| **DepositRequest** | `depositRequest.model.js` | Stores `user`, `account`, `amount`, `status` (`PENDING` / `APPROVED` / `REJECTED`), `userNote`, `adminReason`, `reviewedBy`, `reviewedAt`, and unique `idempotencyKey`. |
| **Transaction** | `transaction.models.js` | Records `fromAccount`, `toAccount`, `amount`, `status` (`PENDING` / `COMPLETED` / `FAILED` / `REVERSED`), and unique `idempotencyKey`. |
| **Ledger** | `ledger.model.js` | Immutable append-only journal (`account`, `amount`, `transaction`, `type`: `DEBIT` / `CREDIT`). All updates and deletes are blocked via Mongoose `pre` hooks. |

---

## API Reference

All responses follow a consistent JSON structure: `{ "success": boolean, "message": string, ... }`.
Protected endpoints require `Authorization: Bearer <accessToken>`.

### Auth (`/api/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new `USER` account and send welcome email |
| `POST` | `/api/auth/login` | Public | Authenticate user, return `accessToken` and set `refreshToken` cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue a fresh `accessToken` |
| `POST` | `/api/auth/logout` | Cookie | Clear refresh token in database and expire cookie |
| `GET` | `/api/auth/me` | Protected | Return logged-in user profile and role |

### Accounts (`/api/accounts`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/accounts/create-account` | Protected | Create a new bank account (`INR`, `USD`, `EUR`, `GBP`) |
| `GET` | `/api/accounts` | Protected | List logged-in user's non-system accounts |
| `GET` | `/api/accounts/:accountId/balance` | Protected | Calculate live ledger-derived balance (owner only) |

### Deposits — Maker-Checker (`/api/deposits`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/deposits` | `USER` | Submit an *"Add Money"* request (`PENDING`) |
| `GET` | `/api/deposits/me` | `USER` | List logged-in user's deposit requests |
| `GET` | `/api/deposits/admin` | `ADMIN` | List all deposit requests (supports `?status=PENDING|APPROVED|REJECTED`) |
| `PATCH` | `/api/deposits/admin/:depositId/approve` | `ADMIN` | Atomically approve and credit user from matching Bank Reserve |
| `PATCH` | `/api/deposits/admin/:depositId/reject` | `ADMIN` | Atomically reject request with optional `adminReason` |

### Transactions (`/api/transactions`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/transactions` | `USER` | Transfer funds (`fromAccount`, `toAccount`, `amount`, `idempotencyKey`) |
| `GET` | `/api/transactions/me` | `USER` | Fetch sent, received, self, and deposit transactions for user's accounts |

---

## Environment Variables

### Backend (`server/.env`)

```env
MONGO_URI=your_mongodb_atlas_connection_string
PORT=3000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

ACCESS_TOKEN_SECRET=your_strong_access_secret
REFRESH_TOKEN_SECRET=your_strong_refresh_secret
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# Brevo Transactional Email Service
BREVO_API_KEY=your_brevo_api_key
SENDER_EMAIL=verified_sender@example.com
SENDER_NAME=ZENTRIX

# One-time Admin Seed (used by server/seed.js)
ADMIN_NAME=Bank Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_strong_admin_password
```

### Frontend (`client/.env`, optional)

```env
VITE_API_BASE_URL=http://localhost:3000/api
```

> Never commit `.env` files or API keys to GitHub. Both `.gitignore` files exclude them.

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested on Node 24)
- **MongoDB Atlas** cluster (replica set is required for ACID transactions)
- **Brevo** account with a verified sender email and API key (`Transactional email` permission)

### 1. Clone the Repository

```bash
git clone https://github.com/DipakGupta2006/Zentrix.git
cd Zentrix
```

### 2. Backend Setup

```bash
cd server
npm install
# Create server/.env using the template above
node seed.js       # One-time: creates ADMIN user & INR Bank Reserve account
npm run dev        # Starts Express server on http://localhost:3000
```

### 3. Frontend Setup

Open a second terminal:

```bash
cd client
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173
```

### 4. Quick Verification Flow
1. **Register** a member account at `/register` and check your inbox (if Brevo blocks your first call from a new IP, click **Yes, authorize the new IP address** in Brevo's alert email or manage Authorized IPs in Brevo settings).
2. **Sign in** at `/login`, open an **`INR` Account**, and copy your 24-character Account ID.
3. Submit an **Add Money** request at `/add-money` (status starts as `PENDING`).
4. **Sign in as Admin** (credentials from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), open **Approval Queue**, and approve or reject the request.
5. Switch back to the member account to see the live ledger balance, send a **Transfer**, and inspect **Transaction History**.

---

## Notes & Future Improvements

- **Multi-Currency Bank Reserve:** `seed.js` currently seeds an `INR` Bank Reserve account. Approving `USD`, `EUR`, or `GBP` deposits requires seeding matching system reserve accounts for those currencies.
- **Axios 401 Auto-Refresh Interceptor:** Session restoration works on page reload via `AuthContext`, while an automatic in-session retry interceptor for expired 15-minute access tokens is planned next.
- **Authenticated Screenshots:** Add dashboard, metal cards, transfer receipt, and admin queue captures to `docs/screenshots/`.
- **Production Deployment:** Deploy backend (Render / Railway) and frontend (Vercel / Netlify) with production `CLIENT_URL` and `VITE_API_BASE_URL` values.

---

## Roadmap

- [x] Project bootstrap, env validation, and MongoDB Atlas connection
- [x] JWT auth (`register`, `login`, `refresh`, `logout`, `me`) + `USER` / `ADMIN` RBAC
- [x] Brevo transactional email service with HTML escaping
- [x] Account model (`isSystemAccount`, `getBalance(session)`), creation & balance endpoints
- [x] Transaction & immutable double-entry Ledger models with mutation-blocking hooks
- [x] One-time idempotent `seed.js` script (Admin user + INR Bank Reserve account)
- [x] Maker-Checker deposit request & Admin approve/reject workflow
- [x] Atomic ACID user-to-user transfers, idempotency & transaction history
- [x] Full React 19 User & Admin dashboard pages with role-based routing
- [x] Custom Swiss Vault responsive UI, virtual metal cards & mobile bottom dock
- [x] Comprehensive README with architecture diagrams & real UI screenshots
- [x] Production deployment (Vercel frontend + Render backend)
- [ ] Axios 401 auto-refresh interceptor & multi-currency reserve seeding

---

<div align="center">

Built by **Dipak Gupta** — [GitHub](https://github.com/DipakGupta2006/Zentrix)

</div>
