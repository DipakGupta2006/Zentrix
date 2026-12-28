import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  formatDate,
  formatMoney,
  generateIdempotencyKey,
  getAuthConfig,
  isValidObjectId,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const Transfer = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [fromAccount, setFromAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("txn")
  );
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const toAccountRef = useRef(null);
  const amountRef = useRef(null);

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    const fetchAccounts = async () => {
      try {
        const authConfig = getAuthConfig(accessToken);
        const response = await api.get("/accounts", authConfig);
        const rawAccounts = response.data.accounts || [];

        const withBalances = await Promise.all(
          rawAccounts.map(async (acc) => {
            try {
              const balRes = await api.get(
                `/accounts/${acc.id}/balance`,
                authConfig
              );
              return { ...acc, balance: balRes.data.balance ?? 0 };
            } catch {
              return { ...acc, balance: 0 };
            }
          })
        );

        if (!active) return;
        setAccounts(withBalances);
        const firstActive = withBalances.find((a) => a.status === "ACTIVE");
        setFromAccount((prev) => prev || firstActive?.id || "");
      } catch (err) {
        if (!active) return;
        setApiError(
          err.response?.data?.message || "Unable to load your accounts."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchAccounts();
    return () => {
      active = false;
    };
  }, [accessToken, refreshKey]);

  const loadAccounts = () => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  };

  const activeAccounts = accounts.filter((a) => a.status === "ACTIVE");
  const selectedAccount = accounts.find((a) => a.id === fromAccount);

  const resetKey = () => setIdempotencyKey(generateIdempotencyKey("txn"));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setReceipt(null);

    const trimmedTo = toAccount.trim();
    const numericAmount = Number(amount);
    const nextErrors = {};

    if (!fromAccount) {
      nextErrors.fromAccount = "Select a sender account.";
    }
    if (!trimmedTo) {
      nextErrors.toAccount = "Recipient account ID is required.";
    } else if (!isValidObjectId(trimmedTo)) {
      nextErrors.toAccount = "Enter a valid 24-character account ID.";
    } else if (trimmedTo === fromAccount) {
      nextErrors.toAccount = "Cannot transfer money to the same account.";
    }

    if (!amount || !Number.isFinite(numericAmount) || numericAmount < 0.01) {
      nextErrors.amount = "Enter a valid amount of at least 0.01.";
    } else if (
      selectedAccount &&
      numericAmount > Number(selectedAccount.balance || 0)
    ) {
      nextErrors.amount = `Insufficient balance (${formatMoney(
        selectedAccount.balance,
        selectedAccount.currency
      )} available).`;
    }

    setErrors(nextErrors);

    if (nextErrors.toAccount) {
      toAccountRef.current?.focus();
      return;
    }
    if (nextErrors.amount) {
      amountRef.current?.focus();
      return;
    }
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await api.post(
        "/transactions",
        {
          fromAccount,
          toAccount: trimmedTo,
          amount: numericAmount,
          idempotencyKey,
        },
        getAuthConfig(accessToken)
      );

      setReceipt({
        ...response.data.transaction,
        currency: selectedAccount?.currency || "INR",
        message: response.data.message,
      });
      setToAccount("");
      setAmount("");
      setErrors({});
      resetKey();
      await loadAccounts();
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          "Transfer could not be completed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Send Money</h1>
          <p className="page-subtitle">
            Atomic ACID transfer with double-entry ledger recording and
            idempotency protection.
          </p>
        </div>
      </header>

      {apiError && (
        <div className="banner is-error" role="alert" aria-live="assertive">
          {apiError}
        </div>
      )}

      {receipt && (
        <section className="receipt-box" role="status" aria-live="polite">
          <h2>{receipt.message || "Transfer completed"}</h2>
          <div className="receipt-grid">
            <div>
              <span>Transaction ID</span>
              <strong className="mono">{shortId(receipt.id)}</strong>
            </div>
            <div>
              <span>Amount</span>
              <strong className="mono">
                {formatMoney(receipt.amount, receipt.currency)}
              </strong>
            </div>
            <div>
              <span>To Account</span>
              <strong className="mono">{shortId(receipt.toAccount)}</strong>
            </div>
            <div>
              <span>Status</span>
              <strong>{receipt.status}</strong>
            </div>
            <div>
              <span>Date</span>
              <strong>{formatDate(receipt.createdAt)}</strong>
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          Loading accounts...
        </div>
      ) : activeAccounts.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p>You need an ACTIVE account before sending money.</p>
            <Link to="/accounts" className="btn-primary">
              Create an account
            </Link>
          </div>
        </div>
      ) : (
        <div className="split-grid">
          <section className="card" aria-labelledby="transfer-form-heading">
            <div className="card-header">
              <h2 id="transfer-form-heading" className="card-title">
                Transfer Details
              </h2>
            </div>

            <form
              className="app-form"
              method="POST"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="field">
                <label htmlFor="transfer-from">From Account</label>
                <select
                  id="transfer-from"
                  name="fromAccount"
                  className="field-select"
                  value={fromAccount}
                  onChange={(e) => {
                    setFromAccount(e.target.value);
                    setErrors((prev) => ({ ...prev, fromAccount: "", amount: "" }));
                    resetKey();
                  }}
                  required
                >
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.currency} · {shortId(acc.id)} —{" "}
                      {formatMoney(acc.balance, acc.currency)}
                    </option>
                  ))}
                </select>
                {errors.fromAccount && (
                  <p className="field-error">{errors.fromAccount}</p>
                )}
              </div>

              <div className="field">
                <label htmlFor="transfer-to">Recipient Account ID</label>
                <input
                  ref={toAccountRef}
                  id="transfer-to"
                  name="toAccount"
                  type="text"
                  className="field-input mono"
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="none"
                  value={toAccount}
                  onChange={(e) => {
                    setToAccount(e.target.value);
                    if (errors.toAccount) {
                      setErrors((prev) => ({ ...prev, toAccount: "" }));
                    }
                    resetKey();
                  }}
                  aria-invalid={errors.toAccount ? "true" : undefined}
                  aria-describedby={
                    errors.toAccount
                      ? "transfer-to-error transfer-to-hint"
                      : "transfer-to-hint"
                  }
                  required
                />
                <p id="transfer-to-hint" className="field-hint">
                  Paste the recipient&apos;s 24-character account ID (must share{" "}
                  {selectedAccount?.currency || "the same"} currency).
                </p>
                {errors.toAccount && (
                  <p id="transfer-to-error" className="field-error">
                    {errors.toAccount}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="transfer-amount">
                  Amount ({selectedAccount?.currency || "INR"})
                </label>
                <input
                  ref={amountRef}
                  id="transfer-amount"
                  name="amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  className="field-input"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (errors.amount) {
                      setErrors((prev) => ({ ...prev, amount: "" }));
                    }
                    resetKey();
                  }}
                  aria-invalid={errors.amount ? "true" : undefined}
                  aria-describedby={
                    errors.amount ? "transfer-amount-error" : undefined
                  }
                  required
                />
                {errors.amount && (
                  <p id="transfer-amount-error" className="field-error">
                    {errors.amount}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary auth-submit"
                disabled={submitting}
                aria-busy={submitting}
              >
                {submitting
                  ? "Processing transfer..."
                  : amount && Number(amount) > 0 && selectedAccount
                    ? `Send ${formatMoney(amount, selectedAccount.currency)}`
                    : "Send Money"}
              </button>
            </form>
          </section>

          <aside className="card" aria-labelledby="transfer-info-heading">
            <div className="card-header">
              <h2 id="transfer-info-heading" className="card-title">
                Transfer Safeguards
              </h2>
            </div>

            {selectedAccount && (
              <div className="kpi-card is-accent" style={{ marginBlockEnd: "1rem" }}>
                <p className="kpi-label">Available Balance</p>
                <p className="kpi-value">
                  {formatMoney(selectedAccount.balance, selectedAccount.currency)}
                </p>
                <p className="kpi-note mono">{selectedAccount.id}</p>
              </div>
            )}

            <ul className="security-list">
              <li className="security-item">
                <span className="security-check" aria-hidden="true">✓</span>
                <div>
                  <strong>Session-Bound Balance Check</strong>
                  <span>Balance is verified inside a MongoDB ACID session.</span>
                </div>
              </li>
              <li className="security-item">
                <span className="security-check" aria-hidden="true">✓</span>
                <div>
                  <strong>Idempotency Key Active</strong>
                  <span className="mono">{shortId(idempotencyKey)}</span>
                </div>
              </li>
              <li className="security-item">
                <span className="security-check" aria-hidden="true">✓</span>
                <div>
                  <strong>Same-Currency Enforcement</strong>
                  <span>Cross-currency transfers are blocked automatically.</span>
                </div>
              </li>
            </ul>
          </aside>
        </div>
      )}
    </div>
  );
};

export default Transfer;
