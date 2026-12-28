import { useEffect, useState } from "react";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  CURRENCIES,
  formatDate,
  formatMoney,
  getAuthConfig,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const getStatusClass = (status) => {
  if (status === "ACTIVE") return "is-success";
  if (status === "FROZEN") return "is-pending";
  return "is-danger";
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
        `New ${created.currency} account created! Confirmation email sent.`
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
          <h1 className="page-title">Accounts</h1>
          <p className="page-subtitle">
            Create multi-currency accounts and share your Account ID to receive
            transfers.
          </p>
        </div>
      </header>

      {error && (
        <div className="banner is-error" role="alert" aria-live="assertive">
          {error}
        </div>
      )}

      {success && (
        <div className="banner is-success" role="status" aria-live="polite">
          {success}
        </div>
      )}

      <section className="card" aria-labelledby="create-account-heading">
        <div className="card-header">
          <h2 id="create-account-heading" className="card-title">
            Open a New Account
          </h2>
        </div>

        <form className="inline-form-row" method="POST" onSubmit={handleCreate}>
          <div className="field">
            <label htmlFor="account-currency">Currency</label>
            <select
              id="account-currency"
              name="currency"
              className="field-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={creating}
            aria-busy={creating}
          >
            {creating ? "Creating..." : "Create Account"}
          </button>
        </form>
      </section>

      <section aria-labelledby="accounts-list-heading">
        <div className="card-header">
          <h2 id="accounts-list-heading" className="card-title">
            My Accounts ({accounts.length})
          </h2>
          <button
            type="button"
            className="btn-sm"
            onClick={loadAccounts}
            disabled={loading}
          >
            Refresh balances
          </button>
        </div>

        {loading ? (
          <div className="auth-loader" role="status" aria-live="polite">
            Loading accounts...
          </div>
        ) : accounts.length === 0 ? (
          <div className="empty-state">
            <p>No accounts yet. Open your first account above!</p>
          </div>
        ) : (
          <div className="account-grid">
            {accounts.map((acc) => (
              <article key={acc.id} className="account-card">
                <div className="account-card-top">
                  <span className="currency-chip">{acc.currency}</span>
                  <span className={`status-pill ${getStatusClass(acc.status)}`}>
                    {acc.status}
                  </span>
                </div>

                <div>
                  <p className="muted small">Live Ledger Balance</p>
                  <p className="account-balance">
                    {formatMoney(acc.balance, acc.currency)}
                  </p>
                </div>

                <div className="account-id-row">
                  <span className="account-id-text" title={acc.id}>
                    {acc.id}
                  </span>
                  <button
                    type="button"
                    className="btn-sm"
                    onClick={() => handleCopy(acc.id)}
                    aria-label={`Copy account ID ${acc.id}`}
                  >
                    {copiedId === acc.id ? "Copied!" : "Copy ID"}
                  </button>
                </div>

                <p className="muted small">
                  Opened {formatDate(acc.createdAt)}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Accounts;
