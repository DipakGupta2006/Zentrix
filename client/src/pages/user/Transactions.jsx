import { useEffect, useState } from "react";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  ArrowDownLeftIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  HistoryIcon,
  RefreshIcon,
} from "../../components/Icons";
import {
  formatDate,
  formatMoney,
  getAuthConfig,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const FILTERS = ["ALL", "SENT", "RECEIVED"];

const getStatusClass = (status) => {
  if (status === "COMPLETED") return "is-success";
  if (status === "PENDING") return "is-pending";
  return "is-danger";
};

const Transactions = () => {
  const { accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    const fetchHistory = async () => {
      try {
        const authConfig = getAuthConfig(accessToken);
        const [accRes, txnRes] = await Promise.all([
          api.get("/accounts", authConfig),
          api.get("/transactions/me", authConfig),
        ]);
        if (!active) return;
        setAccounts(accRes.data.accounts || []);
        setTransactions(txnRes.data.transactions || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load transaction history."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchHistory();
    return () => {
      active = false;
    };
  }, [accessToken, refreshKey]);

  const loadHistory = () => {
    setLoading(true);
    setError("");
    setRefreshKey((k) => k + 1);
  };

  const myAccountIds = new Set(accounts.map((a) => String(a.id)));
  const accountCurrencyMap = Object.fromEntries(
    accounts.map((a) => [String(a.id), a.currency])
  );

  const enriched = transactions.map((txn) => {
    const isSent = myAccountIds.has(String(txn.fromAccount));
    const isReceived = myAccountIds.has(String(txn.toAccount));
    const direction =
      isSent && isReceived ? "SELF" : isSent ? "SENT" : "RECEIVED";
    const currency =
      accountCurrencyMap[String(txn.fromAccount)] ||
      accountCurrencyMap[String(txn.toAccount)] ||
      "INR";
    return { ...txn, direction, currency };
  });

  const primaryCurrency =
    accounts.find((a) => a.currency === "INR")?.currency ||
    accounts[0]?.currency ||
    "INR";

  const totalInflow = enriched
    .filter(
      (t) =>
        t.currency === primaryCurrency &&
        t.status === "COMPLETED" &&
        t.direction === "RECEIVED"
    )
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalOutflow = enriched
    .filter(
      (t) =>
        t.currency === primaryCurrency &&
        t.status === "COMPLETED" &&
        t.direction === "SENT"
    )
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const visible = enriched.filter((txn) => {
    if (filter === "ALL") return true;
    if (filter === "SENT") {
      return txn.direction === "SENT" || txn.direction === "SELF";
    }
    return txn.direction === "RECEIVED" || txn.direction === "SELF";
  });

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="page-kicker">Audit Statement</p>
          <h1 className="page-title">Transaction History</h1>
          <p className="page-subtitle">
            Complete immutable log of sent transfers, received funds, self
            transfers, and approved deposits.
          </p>
        </div>

        <button
          type="button"
          className="btn-sm"
          onClick={loadHistory}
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

      {!loading && enriched.length > 0 && (
        <section className="stats-inline" aria-label="Transaction totals">
          <article className="stat-mini">
            <p className="stat-mini-label">Total Entries</p>
            <p className="stat-mini-value">{enriched.length}</p>
          </article>
          <article className="stat-mini">
            <p className="stat-mini-label">Inflows ({primaryCurrency})</p>
            <p className="stat-mini-value is-credit">
              + {formatMoney(totalInflow, primaryCurrency)}
            </p>
          </article>
          <article className="stat-mini">
            <p className="stat-mini-label">Outflows ({primaryCurrency})</p>
            <p className="stat-mini-value is-debit">
              − {formatMoney(totalOutflow, primaryCurrency)}
            </p>
          </article>
        </section>
      )}

      <div className="filter-bar">
        <div className="filter-tabs" role="group" aria-label="Filter transactions">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              className="filter-tab"
              aria-pressed={filter === item}
              onClick={() => setFilter(item)}
            >
              {item === "ALL" ? "All" : item === "SENT" ? "Sent" : "Received"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          <span className="loader-spinner" aria-hidden="true" />
          <span>Loading ledger statement...</span>
        </div>
      ) : visible.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              <HistoryIcon size={18} />
            </span>
            <p>No transactions match this filter yet.</p>
          </div>
        </div>
      ) : (
        <section className="card" aria-label="Transactions list">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="txn-table-caption"
            className="table-wrapper"
          >
            <table
              className="data-table"
              style={{
                "--label-2": '"From"',
                "--label-3": '"To"',
                "--label-4": '"Amount"',
                "--label-5": '"Status"',
                "--label-6": '"Date"',
              }}
            >
              <caption id="txn-table-caption">
                Showing {visible.length} transaction
                {visible.length === 1 ? "" : "s"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Type</th>
                  <th scope="col">From</th>
                  <th scope="col">To</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col">Date</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((txn) => (
                  <tr key={txn.id}>
                    <th scope="row">
                      <span className="txn-type-cell">
                        <span
                          className={`txn-dir-icon ${
                            txn.direction === "SENT"
                              ? "is-debit"
                              : txn.direction === "SELF"
                                ? "is-self"
                                : "is-credit"
                          }`}
                          aria-hidden="true"
                        >
                          {txn.direction === "SENT" ? (
                            <ArrowUpRightIcon size={15} />
                          ) : txn.direction === "SELF" ? (
                            <ArrowLeftRightIcon size={14} />
                          ) : (
                            <ArrowDownLeftIcon size={15} />
                          )}
                        </span>
                        <span>{txn.direction}</span>
                      </span>
                    </th>
                    <td className="mono small">{shortId(txn.fromAccount)}</td>
                    <td className="mono small">{shortId(txn.toAccount)}</td>
                    <td
                      className={
                        txn.direction === "SENT"
                          ? "amount-debit"
                          : "amount-credit"
                      }
                    >
                      {txn.direction === "SENT" ? "− " : "+ "}
                      {formatMoney(txn.amount, txn.currency)}
                    </td>
                    <td>
                      <span
                        className={`status-pill ${getStatusClass(txn.status)}`}
                      >
                        {txn.status}
                      </span>
                    </td>
                    <td className="muted small">{formatDate(txn.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export default Transactions;
