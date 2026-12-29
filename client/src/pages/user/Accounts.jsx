import { useEffect, useState } from "react";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  ContactlessIcon,
  CopyIcon,
  EmvChipIcon,
  LogoMarkIcon,
  PlusCircleIcon,
  RefreshIcon,
  WalletIcon,
} from "../../components/Icons";
import {
  CURRENCIES,
  formatDate,
  formatMoney,
  getAuthConfig,
  getCurrencySymbol,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const CURRENCY_LABELS = {
  INR: "Indian Rupee",
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "Pound",
};

const getCardFinish = (currency) => {
  const c = String(currency || "INR").toLowerCase();
  if (c === "usd" || c === "eur" || c === "gbp") return `is-${c}`;
  return "is-inr";
};

const Accounts = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [currency, setCurrency] = useState("INR");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [copiedId, setCopiedId] = useState("");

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
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || "Unable to fetch accounts.");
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
    setError("");
    setRefreshKey((k) => k + 1);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setCreating(true);
    try {
      const response = await api.post(
        "/accounts/create-account",
        { currency },
        getAuthConfig(accessToken)
      );
      const created = response.data.account;
      setAccounts((prev) => [{ ...created, balance: 0 }, ...prev]);
      setSuccess(
        `New ${created.currency} vault account opened! Confirmation email sent.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create account right now."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (id) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? "" : curr)), 2000);
    } catch {
      setError("Could not copy automatically. Please copy the ID manually.");
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="page-kicker">Multi-Currency Vaults</p>
          <h1 className="page-title">Accounts</h1>
          <p className="page-subtitle">
            Open currency-specific accounts and share your full Account ID to
            receive instant peer transfers.
          </p>
        </div>

        <button
          type="button"
          className="btn-sm"
          onClick={loadAccounts}
          disabled={loading}
        >
          <RefreshIcon size={15} />
          <span>Refresh balances</span>
        </button>
      </header>

      {error && (
        <div className="banner is-error" role="alert" aria-live="assertive">
          <AlertCircleIcon size={17} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="banner is-success" role="status" aria-live="polite">
          <CheckCircleIcon size={17} />
          <span>{success}</span>
        </div>
      )}

      <section className="card" aria-labelledby="create-account-heading">
        <div className="card-header">
          <h2 id="create-account-heading" className="card-title">
            Open a New Account
          </h2>
        </div>

        <form className="app-form" method="POST" onSubmit={handleCreate}>
          <fieldset
            style={{ border: 0, margin: 0, padding: 0 }}
            aria-label="Choose account currency"
          >
            <div className="currency-choices">
              {CURRENCIES.map((cur) => (
                <label key={cur} className="currency-choice">
                  <input
                    type="radio"
                    name="currency"
                    value={cur}
                    checked={currency === cur}
                    onChange={() => setCurrency(cur)}
                  />
                  <strong>
                    {getCurrencySymbol(cur).trim()} {cur}
                  </strong>
                  <span>{CURRENCY_LABELS[cur]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <button
              type="submit"
              className="btn-primary"
              disabled={creating}
              aria-busy={creating}
            >
              <PlusCircleIcon size={16} />
              <span>
                {creating
                  ? "Opening account..."
                  : `Open ${currency} Account`}
              </span>
            </button>
          </div>
        </form>
      </section>

      <section aria-labelledby="accounts-list-heading">
        <div className="card-header">
          <h2 id="accounts-list-heading" className="card-title">
            My Accounts ({accounts.length})
          </h2>
        </div>

        {loading ? (
          <div className="auth-loader" role="status" aria-live="polite">
            <span className="loader-spinner" aria-hidden="true" />
            <span>Loading accounts and live balances...</span>
          </div>
        ) : accounts.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <WalletIcon size={18} />
              </span>
              <p>No accounts yet. Open your first account above!</p>
            </div>
          </div>
        ) : (
          <div className="account-grid">
            {accounts.map((acc) => {
              const isCopied = copiedId === acc.id;
              return (
                <article key={acc.id} className="bank-card-wrap">
                  <div className={`bank-card ${getCardFinish(acc.currency)}`}>
                    <div className="bank-card-top">
                      <span className="bank-card-brand">
                        <LogoMarkIcon size={14} />
                        ZENTRIX {CURRENCY_LABELS[acc.currency] || ""}
                      </span>
                      <span
                        className={`bank-card-status${
                          acc.status === "FROZEN"
                            ? " is-frozen"
                            : acc.status === "CLOSED"
                              ? " is-closed"
                              : ""
                        }`}
                      >
                        {acc.status}
                      </span>
                    </div>

                    <div className="bank-card-chip-row">
                      <EmvChipIcon />
                      <ContactlessIcon />
                    </div>

                    <div>
                      <p className="bank-card-balance-label">
                        Live Ledger Balance
                      </p>
                      <p className="bank-card-balance">
                        {formatMoney(acc.balance, acc.currency)}
                      </p>
                    </div>

                    <div className="bank-card-footer">
                      <span className="bank-card-number">
                        •••• {String(acc.id).slice(-4)}
                      </span>
                      <span className="bank-card-currency">{acc.currency}</span>
                    </div>
                  </div>

                  <div className="bank-card-meta">
                    <div className="account-id-row">
                      <span className="account-id-text" title={acc.id}>
                        {acc.id}
                      </span>
                      <button
                        type="button"
                        className={`btn-sm${isCopied ? " is-copied" : ""}`}
                        onClick={() => handleCopy(acc.id)}
                        aria-label={`Copy account ID ${acc.id}`}
                      >
                        {isCopied ? (
                          <>
                            <CheckIcon size={14} />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <CopyIcon size={14} />
                            <span>Copy ID</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="muted small" style={{ margin: 0 }}>
                      Opened {formatDate(acc.createdAt)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Accounts;
