import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  formatDate,
  formatMoney,
  generateIdempotencyKey,
  getAuthConfig,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const MAX_DEPOSIT = 100000;

const getStatusClass = (status) => {
  if (status === "APPROVED") return "is-success";
  if (status === "PENDING") return "is-pending";
  return "is-danger";
};

const AddMoney = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [accountId, setAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [userNote, setUserNote] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    generateIdempotencyKey("dep")
  );
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    const fetchData = async () => {
      try {
        const authConfig = getAuthConfig(accessToken);
        const [accRes, depRes] = await Promise.all([
          api.get("/accounts", authConfig),
          api.get("/deposits/me", authConfig),
        ]);

        if (!active) return;
        const activeAccounts = (accRes.data.accounts || []).filter(
          (acc) => acc.status === "ACTIVE"
        );
        setAccounts(accRes.data.accounts || []);
        setDeposits(depRes.data.deposits || []);
        setAccountId((prev) => prev || activeAccounts[0]?.id || "");
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load deposit information."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [accessToken, refreshKey]);

  const loadData = () => {
    setLoading(true);
    setError("");
    setRefreshKey((k) => k + 1);
  };

  const accountCurrencyMap = Object.fromEntries(
    accounts.map((a) => [String(a.id), a.currency])
  );
  const activeAccounts = accounts.filter((a) => a.status === "ACTIVE");

  const resetKey = () => setIdempotencyKey(generateIdempotencyKey("dep"));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const numericAmount = Number(amount);

    if (!accountId) {
      setError("Please select a target account.");
      return;
    }

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < 0.01 ||
      numericAmount > MAX_DEPOSIT
    ) {
      setError(`Amount must be between 0.01 and ${MAX_DEPOSIT}.`);
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post(
        "/deposits",
        {
          account: accountId,
          amount: numericAmount,
          userNote: userNote.trim(),
          idempotencyKey,
        },
        getAuthConfig(accessToken)
      );

      setSuccess(
        response.data.message ||
          "Deposit request submitted for admin approval."
      );
      setAmount("");
      setUserNote("");
      resetKey();
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit deposit request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Add Money</h1>
          <p className="page-subtitle">
            Submit a deposit request — once an admin approves it, funds are
            credited via double-entry ledger.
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

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          Loading...
        </div>
      ) : (
        <div className="split-grid">
          <section className="card" aria-labelledby="deposit-form-heading">
            <div className="card-header">
              <h2 id="deposit-form-heading" className="card-title">
                New Deposit Request
              </h2>
            </div>

            {activeAccounts.length === 0 ? (
              <div className="empty-state">
                <p>You need an ACTIVE account before requesting a deposit.</p>
                <Link to="/accounts" className="btn-primary">
                  Open an account
                </Link>
              </div>
            ) : (
              <form
                className="app-form"
                method="POST"
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="field">
                  <label htmlFor="deposit-account">Target Account</label>
                  <select
                    id="deposit-account"
                    name="account"
                    className="field-select"
                    value={accountId}
                    onChange={(e) => {
                      setAccountId(e.target.value);
                      resetKey();
                    }}
                    required
                  >
                    {activeAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.currency} Account — {shortId(acc.id)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="deposit-amount">Amount</label>
                  <input
                    id="deposit-amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    max={MAX_DEPOSIT}
                    step="0.01"
                    inputMode="decimal"
                    className="field-input"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      resetKey();
                    }}
                    aria-describedby="deposit-amount-hint"
                    required
                  />
                  <p id="deposit-amount-hint" className="field-hint">
                    Min 0.01 · Max {MAX_DEPOSIT.toLocaleString("en-IN")} per
                    request.
                  </p>
                </div>

                <div className="field">
                  <label htmlFor="deposit-note">Note (optional)</label>
                  <textarea
                    id="deposit-note"
                    name="userNote"
                    maxLength={200}
                    className="field-textarea"
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary auth-submit"
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Deposit Request"}
                </button>
              </form>
            )}
          </section>

          <section className="card" aria-labelledby="my-deposits-heading">
            <div className="card-header">
              <h2 id="my-deposits-heading" className="card-title">
                My Deposit Requests ({deposits.length})
              </h2>
              <button type="button" className="btn-sm" onClick={loadData}>
                Refresh
              </button>
            </div>

            {deposits.length === 0 ? (
              <div className="empty-state">
                <p>No deposit requests submitted yet.</p>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="my-deposits-heading"
                className="table-wrapper"
              >
                <table
                  className="data-table"
                  style={{
                    "--label-2": '"Account"',
                    "--label-3": '"Status"',
                    "--label-4": '"Notes"',
                    "--label-5": '"Date"',
                  }}
                >
                  <thead>
                    <tr>
                      <th scope="col">Amount</th>
                      <th scope="col">Account</th>
                      <th scope="col">Status</th>
                      <th scope="col">Notes</th>
                      <th scope="col">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deposits.map((dep) => {
                      const cur =
                        accountCurrencyMap[String(dep.account)] || "INR";
                      return (
                        <tr key={dep.id}>
                          <th scope="row" className="mono">
                            {formatMoney(dep.amount, cur)}
                          </th>
                          <td className="mono small">{shortId(dep.account)}</td>
                          <td>
                            <span
                              className={`status-pill ${getStatusClass(
                                dep.status
                              )}`}
                            >
                              {dep.status}
                            </span>
                          </td>
                          <td className="small muted">
                            {dep.status === "REJECTED" && dep.adminReason
                              ? `Rejected: ${dep.adminReason}`
                              : dep.userNote || "—"}
                          </td>
                          <td className="small muted">
                            {formatDate(dep.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default AddMoney;
