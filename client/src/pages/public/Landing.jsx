import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "../../styles/public.css";

const Landing = () => {
  const { user } = useAuth();
  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <div className="landing">
      <section className="hero" aria-labelledby="hero-heading">
        <div>
          <span className="hero-eyebrow">Immutable Double-Entry Ledger</span>
          <h1 id="hero-heading" className="hero-title">
            Next-Gen Banking Built on Verifiable Truth.
          </h1>
          <p className="hero-subtitle">
            ZENTRIX combines an append-only ledger, Maker-Checker deposit
            approvals, atomic MongoDB ACID transfers, and idempotency protection
            — so every rupee is accounted for and never altered.
          </p>

          <div className="hero-actions">
            {user ? (
              <Link to={dashboardPath} className="btn-primary">
                {user.role === "ADMIN" ? "Open Admin Panel" : "Go to Dashboard"}
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary">
                  Open Account
                </Link>
                <Link to="/login" className="btn-secondary">
                  Log in
                </Link>
              </>
            )}
          </div>

          <div className="hero-metrics">
            <div>
              <p className="metric-value">Zero-Sum</p>
              <p className="metric-label">Double-entry accounting</p>
            </div>
            <div>
              <p className="metric-value">ACID Safe</p>
              <p className="metric-label">Atomic transfer sessions</p>
            </div>
            <div>
              <p className="metric-value">Maker-Checker</p>
              <p className="metric-label">Admin-verified deposits</p>
            </div>
          </div>
        </div>

        <aside className="ledger-preview" aria-label="Sample ledger preview">
          <div className="preview-top">
            <span className="preview-tag">Sample Ledger Preview</span>
            <span className="preview-pill">ACTIVE · INR</span>
          </div>

          <p className="preview-balance-label">Derived Balance (Credit − Debit)</p>
          <p className="preview-balance">₹ 3,500.00</p>

          <ul className="preview-rows">
            <li className="preview-row">
              <div>
                <p className="preview-row-title">Deposit Approved</p>
                <p className="preview-row-meta">Bank Reserve → Personal Account</p>
              </div>
              <span className="preview-amt is-credit">+ ₹5,000.00</span>
            </li>
            <li className="preview-row">
              <div>
                <p className="preview-row-title">Transfer Sent</p>
                <p className="preview-row-meta">Atomic · Idempotency protected</p>
              </div>
              <span className="preview-amt is-debit">− ₹1,500.00</span>
            </li>
          </ul>
        </aside>
      </section>

      <section id="features" aria-labelledby="features-heading">
        <div className="section-head">
          <p className="section-kicker">Core Architecture</p>
          <h2 id="features-heading" className="section-title">
            Engineered like a real banking core.
          </h2>
          <p className="section-desc">
            Every operation prioritizes data integrity, auditability, and
            double-charge safety from database schema to API response.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 7h16M4 12h10M4 17h16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <h3>Immutable Ledger</h3>
            <p>
              Balances are never stored as editable numbers. Schema hooks block
              every update, replace, and delete so history stays permanent.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h3>Maker-Checker Deposits</h3>
            <p>
              Users submit deposit requests, and administrators approve or
              reject them with atomic status guards and full audit timestamps.
            </p>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <h3>Idempotent Transfers</h3>
            <p>
              Unique idempotency keys and session-bound balance checks prevent
              duplicate debits during retries or concurrent double clicks.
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
            role-based access control and real-time Brevo alerts.
          </p>
        </div>

        <ul className="security-list">
          <li className="security-item">
            <span className="security-check" aria-hidden="true">✓</span>
            <div>
              <strong>JWT + HttpOnly Token Rotation</strong>
              <span>Short-lived access tokens paired with rotating refresh cookies.</span>
            </div>
          </li>
          <li className="security-item">
            <span className="security-check" aria-hidden="true">✓</span>
            <div>
              <strong>Role-Based Access Control (USER / ADMIN)</strong>
              <span>Strict middleware guards and ownership checks on every account.</span>
            </div>
          </li>
          <li className="security-item">
            <span className="security-check" aria-hidden="true">✓</span>
            <div>
              <strong>Transactional Email Alerts (Brevo)</strong>
              <span>Instant notifications for signups, accounts, deposits, and transfers.</span>
            </div>
          </li>
        </ul>
      </section>

      <footer className="landing-footer">
        <span>© 2026 ZENTRIX — Next-Gen Banking Ecosystem</span>
        <span>Built with MongoDB, Express, React &amp; Node.js</span>
      </footer>
    </div>
  );
};

export default Landing;
