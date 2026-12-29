import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  InboxIcon,
  PlusCircleIcon,
  RefreshIcon,
  ShieldCheckIcon,
} from "../../components/Icons";
import {
  formatDate,
  formatMoney,
  generateIdempotencyKey,
  getAuthConfig,
  getCurrencySymbol,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const MAX_DEPOSIT = 100000;
const PRESET_AMOUNTS = [500, 1000, 5000, 10000, 25000];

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
  const selectedCurrency = accountCurrencyMap[String(accountId)] || "INR";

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
          <p className="page-kicker">Maker-Checker Funding</p>
          <h1 className="page-title">Add Money</h1>
          <p className="page-subtitle">
            Submit a deposit request to fund your vault — credits post from the
            Bank Reserve ledger after administrator review.
          </p>
        </div>

        <button
          type="button"
          className="btn-sm"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshIcon size={15} />
          <span>Refresh</span>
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

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          <span className="loader-spinner" aria-hidden="true" />
          <span>Loading deposit requests...</span>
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
                <span className="empty-state-icon" aria-hidden="true">
                  <InboxIcon size={18} />
                </span>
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
                        {acc.currency} Account — •••• {String(acc.id).slice(-4)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="deposit-amount">
                    Amount ({selectedCurrency})
                  </label>
                  <input
                    id="deposit-amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    max={MAX_DEPOSIT}
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0.00"
                    className="field-input mono"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      resetKey();
                    }}
                    aria-describedby="deposit-amount-hint"
                    required
                  />
                  <div className="preset-row" role="group" aria-label="Quick amount presets">
                    {PRESET_AMOUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`preset-chip${
                          Number(amount) === preset ? " is-active" : ""
                        }`}
                        onClick={() => {
                          setAmount(String(preset));
                          resetKey();
                        }}
                      >
                        {getCurrencySymbol(selectedCurrency).trim()}
                        {preset.toLocaleString("en-IN")}
                      </button>
                    ))}
                  </div>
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
                    placeholder="e.g., Monthly savings top-up"
                    className="field-textarea"
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                  />
                </div>

                <div className="info-callout">
                  <ShieldCheckIcon size={17} />
                  <span>
                    Requests enter <strong>PENDING</strong> status first and
                    never alter balances until approved by an administrator.
                    Key: <span className="mono">{shortId(idempotencyKey)}</span>
                  </span>
                </div>

                <button
                  type="submit"
                  className="btn-primary auth-submit"
                  disabled={submitting}
                  aria-busy={submitting}
                >
                  <PlusCircleIcon size={16} />
                  <span>
                    {submitting
                      ? "Submitting request..."
                      : amount && Number(amount) > 0
                        ? `Request ${formatMoney(amount, selectedCurrency)}`
                        : "Submit Deposit Request"}
                  </span>
                </button>
              </form>
            )}
          </section>

          <section className="card" aria-labelledby="my-deposits-heading">
            <div className="card-header">
              <h2 id="my-deposits-heading" className="card-title">
                My Deposit Requests ({deposits.length})
              </h2>
            </div>

            {deposits.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon" aria-hidden="true">
                  <InboxIcon size={18} />
                </span>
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
                            {dep.status === "REJECTED" && dep.adminReason ? (
                              <span className="row-reason">
                                Reason: {dep.adminReason}
                              </span>
                            ) : (
                              dep.userNote || "—"
                            )}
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
