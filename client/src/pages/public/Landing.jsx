import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  ArrowDownLeftIcon,
  ArrowLeftRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckCircleIcon,
  ContactlessIcon,
  EmvChipIcon,
  LayersIcon,
  LockIcon,
  LogoMarkIcon,
  MailIcon,
  ShieldCheckIcon,
} from "../../components/Icons";
import "../../styles/public.css";

const Landing = () => {
  const { user } = useAuth();
  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <div className="landing">
      <section className="hero" aria-labelledby="hero-heading">
        <div>
          <span className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            Immutable Double-Entry Ledger
          </span>

          <h1 id="hero-heading" className="hero-title">
            Private-grade banking built on{" "}
            <span className="hero-title-accent">verifiable truth.</span>
          </h1>

          <p className="hero-subtitle">
            ZENTRIX pairs an append-only ledger with Maker-Checker deposit
            approvals, atomic MongoDB ACID transfers, and idempotency keys — so
            every rupee is traceable, balanced, and never silently altered.
          </p>

          <div className="hero-actions">
            {user ? (
              <Link to={dashboardPath} className="btn-primary">
                <span>
                  {user.role === "ADMIN" ? "Open Admin Console" : "Go to Dashboard"}
                </span>
                <ArrowRightIcon size={16} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary">
                  <span>Open Account</span>
                  <ArrowRightIcon size={16} />
                </Link>
                <Link to="/login" className="btn-secondary">
                  Sign in to Vault
                </Link>
              </>
            )}
          </div>

          <div className="hero-trust-row">
            <div>
              <p className="metric-value">Zero-Sum</p>
              <p className="metric-label">Paired DEBIT &amp; CREDIT entries</p>
            </div>
            <div>
              <p className="metric-value">ACID Safe</p>
              <p className="metric-label">Rollback-proof sessions</p>
            </div>
            <div>
              <p className="metric-value">Maker-Checker</p>
              <p className="metric-label">Admin-verified deposits</p>
            </div>
          </div>
        </div>

        <aside className="vault-showcase" aria-label="Sample vault card and ledger preview">
          <div className="ledger-preview">
            <div className="preview-card-head">
              <span className="preview-brand-row">
                <LogoMarkIcon size={16} />
                ZENTRIX PRIVATE
              </span>
              <span className="preview-pill">ACTIVE · INR</span>
            </div>

            <div className="preview-chip-row">
              <EmvChipIcon />
              <ContactlessIcon />
            </div>

            <p className="preview-balance-label">Live Derived Balance</p>
            <p className="preview-balance">₹ 3,500.00</p>

            <div className="preview-account-meta">
              <span>•••• •••• 5753</span>
              <span>LEDGER v1</span>
            </div>
          </div>

          <div className="preview-ledger-panel">
            <div className="preview-ledger-head">
              <span>Sample Ledger Entries</span>
              <span>Credit − Debit</span>
            </div>

            <ul className="preview-rows">
              <li className="preview-row">
                <div className="preview-row-left">
                  <span className="preview-row-icon is-credit" aria-hidden="true">
                    <ArrowDownLeftIcon size={16} />
                  </span>
                  <div>
                    <p className="preview-row-title">Deposit Approved</p>
                    <p className="preview-row-meta">Bank Reserve → Personal</p>
                  </div>
                </div>
                <span className="preview-amt is-credit">+ ₹5,000.00</span>
              </li>

              <li className="preview-row">
                <div className="preview-row-left">
                  <span className="preview-row-icon is-debit" aria-hidden="true">
                    <ArrowUpRightIcon size={16} />
                  </span>
                  <div>
                    <p className="preview-row-title">Transfer Sent</p>
                    <p className="preview-row-meta">Atomic · Idempotent</p>
                  </div>
                </div>
                <span className="preview-amt is-debit">− ₹1,500.00</span>
              </li>
            </ul>
          </div>
        </aside>
      </section>

      <section id="features" aria-labelledby="features-heading">
        <div className="section-head">
          <p className="section-kicker">Core Architecture</p>
          <h2 id="features-heading" className="section-title">
            Engineered like a real banking core.
          </h2>
          <p className="section-desc">
            Every operation prioritizes integrity, auditability, and
            double-charge protection — from database schema hooks to API
            responses.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card is-obsidian">
            <span className="feature-icon" aria-hidden="true">
              <LayersIcon size={20} />
            </span>
            <h3>Immutable Ledger</h3>
            <p>
              Balances are never stored as editable fields. Schema pre-hooks
              block every update, replace, and delete so history remains
              permanent.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <CheckCircleIcon size={20} />
            </span>
            <h3>Maker-Checker Deposits</h3>
            <p>
              Users submit deposit requests, and administrators approve or
              reject them with atomic status guards and full audit timestamps.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <ArrowLeftRightIcon size={20} />
            </span>
            <h3>Idempotent Transfers</h3>
            <p>
              Unique UUID idempotency keys and session-bound balance checks
              prevent duplicate debits during retries or rapid double clicks.
            </p>
          </article>
        </div>
      </section>

      <section aria-labelledby="flow-heading">
        <div className="section-head">
          <p className="section-kicker">How Funds Move</p>
          <h2 id="flow-heading" className="section-title">
            Three strict steps before money settles.
          </h2>
        </div>

        <div className="flow-strip">
          <article className="flow-step">
            <span className="flow-num">01 · REQUEST</span>
            <h3>Customer Initiates</h3>
            <p>
              Submit a deposit or peer transfer with a unique idempotency key
              and receive instant confirmation via email.
            </p>
          </article>

          <article className="flow-step">
            <span className="flow-num">02 · VERIFY</span>
            <h3>Guard &amp; Authorize</h3>
            <p>
              RBAC checks, ownership validation, currency matching, and admin
              review verify every request before touching funds.
            </p>
          </article>

          <article className="flow-step">
            <span className="flow-num">03 · SETTLE</span>
            <h3>Atomic Ledger Commit</h3>
            <p>
              Inside a single MongoDB ACID session, paired DEBIT and CREDIT
              rows commit together — or roll back cleanly on failure.
            </p>
          </article>
        </div>
      </section>

      <section id="security" className="security-panel" aria-labelledby="security-heading">
        <div>
          <p className="section-kicker">Security First</p>
          <h2 id="security-heading" className="section-title">
            Protected at every layer of the stack.
          </h2>
          <p className="section-desc">
            From password hashing and cookie-isolated refresh tokens to strict
            role-based access control and instant Brevo email alerts.
          </p>
        </div>

        <ul className="security-list">
          <li className="security-item">
            <span className="security-check" aria-hidden="true">
              <LockIcon size={17} />
            </span>
            <div>
              <strong>JWT + HttpOnly Token Rotation</strong>
              <span>
                Short-lived access tokens paired with rotating refresh cookies.
              </span>
            </div>
          </li>

          <li className="security-item">
            <span className="security-check" aria-hidden="true">
              <ShieldCheckIcon size={17} />
            </span>
            <div>
              <strong>Role-Based Access Control (USER / ADMIN)</strong>
              <span>
                Strict middleware guards and IDOR ownership checks per account.
              </span>
            </div>
          </li>

          <li className="security-item">
            <span className="security-check" aria-hidden="true">
              <MailIcon size={17} />
            </span>
            <div>
              <strong>Transactional Email Alerts (Brevo)</strong>
              <span>
                Real-time notifications for signups, accounts, deposits, and
                transfers.
              </span>
            </div>
          </li>
        </ul>
      </section>

      <section className="cta-band" aria-labelledby="cta-heading">
        <div>
          <h2 id="cta-heading">Ready to experience auditable banking?</h2>
          <p>
            Open a multi-currency account in seconds and explore the full
            Maker-Checker and double-entry ledger workflow.
          </p>
        </div>
        <Link to={user ? dashboardPath : "/register"} className="btn-brass">
          <span>{user ? "Open Dashboard" : "Create Free Account"}</span>
          <ArrowRightIcon size={16} />
        </Link>
      </section>

      <footer className="landing-footer">
        <span className="footer-brand">
          <LogoMarkIcon size={16} />
          ZENTRIX
        </span>
        <span>© 2026 ZENTRIX · Built with MongoDB, Express, React &amp; Node.js</span>
      </footer>
    </div>
  );
};

export default Landing;
