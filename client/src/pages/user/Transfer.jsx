import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  ArrowLeftRightIcon,
  CheckCircleIcon,
  ContactlessIcon,
  EmvChipIcon,
  KeyIcon,
  LockIcon,
  LogoMarkIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "../../components/Icons";
import {
  formatDate,
  formatMoney,
  generateIdempotencyKey,
  getAuthConfig,
  getCurrencySymbol,
  isValidObjectId,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const PRESET_AMOUNTS = [100, 500, 1000, 5000];

const getCardFinish = (currency) => {
  const c = String(currency || "INR").toLowerCase();
  if (c === "usd" || c === "eur" || c === "gbp") return `is-${c}`;
  return "is-inr";
};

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
  const availableBalance = Number(selectedAccount?.balance || 0);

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
    } else if (selectedAccount && numericAmount > availableBalance) {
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
          <p className="page-kicker">Atomic ACID Settlement</p>
          <h1 className="page-title">Send Money</h1>
          <p className="page-subtitle">
            Instant peer-to-peer transfer backed by double-entry ledger pairs
            and unique idempotency keys.
          </p>
        </div>
      </header>

      {apiError && (
        <div className="banner is-error" role="alert" aria-live="assertive">
          <AlertCircleIcon size={17} />
          <span>{apiError}</span>
        </div>
      )}

      {receipt && (
        <section className="receipt-box" role="status" aria-live="polite">
          <div className="receipt-head">
            <CheckCircleIcon size={20} />
            <h2>{receipt.message || "Transfer completed"}</h2>
          </div>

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
          <span className="loader-spinner" aria-hidden="true" />
          <span>Loading accounts...</span>
        </div>
      ) : activeAccounts.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              <WalletIcon size={18} />
            </span>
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
                    setErrors((prev) => ({
                      ...prev,
                      fromAccount: "",
                      amount: "",
                    }));
                    resetKey();
                  }}
                  required
                >
                  {activeAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.currency} · •••• {String(acc.id).slice(-4)} —{" "}
                      {formatMoney(acc.balance, acc.currency)}
                    </option>
                  ))}
                </select>
                {errors.fromAccount && (
                  <p className="field-error">
                    <AlertCircleIcon size={14} />
                    <span>{errors.fromAccount}</span>
                  </p>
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
                  placeholder="Paste 24-character account ID"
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
                  Recipient account must share{" "}
                  <strong>{selectedAccount?.currency || "the same"}</strong>{" "}
                  currency.
                </p>
                {errors.toAccount && (
                  <p id="transfer-to-error" className="field-error">
                    <AlertCircleIcon size={14} />
                    <span>{errors.toAccount}</span>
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
                  placeholder="0.00"
                  className="field-input mono"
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
                <div className="preset-row" role="group" aria-label="Quick transfer amounts">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`preset-chip${
                        Number(amount) === preset ? " is-active" : ""
                      }`}
                      onClick={() => {
                        setAmount(String(preset));
                        if (errors.amount) {
                          setErrors((prev) => ({ ...prev, amount: "" }));
                        }
                        resetKey();
                      }}
                    >
                      {getCurrencySymbol(selectedAccount?.currency || "INR").trim()}
                      {preset.toLocaleString("en-IN")}
                    </button>
                  ))}
                  {availableBalance > 0 && (
                    <button
                      type="button"
                      className="preset-chip"
                      onClick={() => {
                        setAmount(String(availableBalance));
                        if (errors.amount) {
                          setErrors((prev) => ({ ...prev, amount: "" }));
                        }
                        resetKey();
                      }}
                    >
                      Max
                    </button>
                  )}
                </div>
                {errors.amount && (
                  <p id="transfer-amount-error" className="field-error">
                    <AlertCircleIcon size={14} />
                    <span>{errors.amount}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn-primary auth-submit"
                disabled={submitting}
                aria-busy={submitting}
              >
                <ArrowLeftRightIcon size={16} />
                <span>
                  {submitting
                    ? "Processing transfer..."
                    : amount && Number(amount) > 0 && selectedAccount
                      ? `Send ${formatMoney(amount, selectedAccount.currency)}`
                      : "Send Money"}
                </span>
              </button>
            </form>
          </section>

          <aside className="card" aria-labelledby="transfer-info-heading">
            <div className="card-header">
              <h2 id="transfer-info-heading" className="card-title">
                Source Card &amp; Safeguards
              </h2>
            </div>

            {selectedAccount && (
              <div
                className={`bank-card ${getCardFinish(selectedAccount.currency)}`}
                style={{ marginBlockEnd: "1.15rem" }}
              >
                <div className="bank-card-top">
                  <span className="bank-card-brand">
                    <LogoMarkIcon size={14} />
                    ZENTRIX
                  </span>
                  <span className="bank-card-status">
                    {selectedAccount.status}
                  </span>
                </div>

                <div className="bank-card-chip-row">
                  <EmvChipIcon />
                  <ContactlessIcon />
                </div>

                <div>
                  <p className="bank-card-balance-label">Available Balance</p>
                  <p className="bank-card-balance">
                    {formatMoney(
                      selectedAccount.balance,
                      selectedAccount.currency
                    )}
                  </p>
                </div>

                <div className="bank-card-footer">
                  <span className="bank-card-number">
                    •••• {String(selectedAccount.id).slice(-4)}
                  </span>
                  <span className="bank-card-currency">
                    {selectedAccount.currency}
                  </span>
                </div>
              </div>
            )}

            <ul className="security-list">
              <li className="security-item">
                <span className="security-check" aria-hidden="true">
                  <ShieldCheckIcon size={16} />
                </span>
                <div>
                  <strong>Session-Bound Balance Check</strong>
                  <span>
                    Balance is verified live inside the MongoDB ACID session.
                  </span>
                </div>
              </li>
              <li className="security-item">
                <span className="security-check" aria-hidden="true">
                  <KeyIcon size={16} />
                </span>
                <div>
                  <strong>Idempotency Key Active</strong>
                  <span className="mono">{shortId(idempotencyKey)}</span>
                </div>
              </li>
              <li className="security-item">
                <span className="security-check" aria-hidden="true">
                  <LockIcon size={16} />
                </span>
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
