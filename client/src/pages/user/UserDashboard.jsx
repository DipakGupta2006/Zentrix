import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  formatDate,
  formatMoney,
  getAuthConfig,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const getStatusClass = (status) => {
  if (status === "ACTIVE" || status === "APPROVED" || status === "COMPLETED") {
    return "is-success";
  }
  if (status === "PENDING") return "is-pending";
  if (status === "REJECTED" || status === "FAILED" || status === "CLOSED") {
    return "is-danger";
  }
  return "is-neutral";
};

const UserDashboard = () => {
  const { user, accessToken } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    const loadDashboard = async () => {
      try {
        const authConfig = getAuthConfig(accessToken);
        const [accRes, depRes, txnRes] = await Promise.all([
          api.get("/accounts", authConfig),
          api.get("/deposits/me", authConfig),
          api.get("/transactions/me", authConfig),
        ]);

        const rawAccounts = accRes.data.accounts || [];
        const accountsWithBalances = await Promise.all(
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
        setAccounts(accountsWithBalances);
        setDeposits(depRes.data.deposits || []);
        setTransactions(txnRes.data.transactions || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load dashboard data."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [accessToken]);

  const myAccountIds = new Set(accounts.map((a) => String(a.id)));
  const accountCurrencyMap = Object.fromEntries(
    accounts.map((a) => [String(a.id), a.currency])
  );

  const pendingDepositsCount = deposits.filter(
    (d) => d.status === "PENDING"
  ).length;
  const primaryAccount =
    accounts.find((a) => a.currency === "INR") || accounts[0];

  const totalsByCurrency = accounts.reduce((acc, item) => {
    acc[item.currency] = (acc[item.currency] || 0) + Number(item.balance || 0);
    return acc;
  }, {});

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Hello, {user?.name || "there"}</h1>
          <p className="page-subtitle">
            Overview of your ZENTRIX accounts, deposits, and recent transfers.
          </p>
        </div>

        <div className="header-actions">
          <Link to="/add-money" className="btn-secondary">
            Add Money
          </Link>
          <Link to="/transfer" className="btn-primary">
            Send Money
          </Link>
        </div>
      </header>

      {error && (
        <div className="banner is-error" role="alert" aria-live="assertive">
          {error}
        </div>
      )}

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          Loading dashboard...
        </div>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Account summary">
            <article className="kpi-card is-accent">
              <p className="kpi-label">
                {primaryAccount
                  ? `Primary Balance (${primaryAccount.currency})`
                  : "Primary Balance"}
              </p>
              <p className="kpi-value">
                {primaryAccount
                  ? formatMoney(primaryAccount.balance, primaryAccount.currency)
                  : "₹0.00"}
              </p>
              <p className="kpi-note">Derived live from immutable ledger</p>
            </article>

            <article className="kpi-card">
              <p className="kpi-label">Active Accounts</p>
              <p className="kpi-value">{accounts.length}</p>
              <p className="kpi-note">
                {Object.keys(totalsByCurrency).join(", ") || "None yet"}
              </p>
            </article>

            <article className="kpi-card">
              <p className="kpi-label">Pending Deposits</p>
              <p className="kpi-value">{pendingDepositsCount}</p>
              <p className="kpi-note">Awaiting admin approval</p>
            </article>

            <article className="kpi-card">
              <p className="kpi-label">Total Transactions</p>
              <p className="kpi-value">{transactions.length}</p>
              <p className="kpi-note">All sent, received &amp; deposits</p>
            </article>
          </section>

          <section className="card" aria-labelledby="dash-accounts-title">
            <div className="card-header">
              <h2 id="dash-accounts-title" className="card-title">
                Your Accounts
              </h2>
              <Link to="/accounts" className="card-link">
                Manage accounts →
              </Link>
            </div>

            {accounts.length === 0 ? (
              <div className="empty-state">
                <p>You haven&apos;t created a bank account yet.</p>
                <Link to="/accounts" className="btn-primary">
                  Create your first account
                </Link>
              </div>
            ) : (
              <div className="account-grid">
                {accounts.map((acc) => (
                  <article key={acc.id} className="account-card">
                    <div className="account-card-top">
                      <span className="currency-chip">{acc.currency}</span>
                      <span
                        className={`status-pill ${getStatusClass(acc.status)}`}
                      >
                        {acc.status}
                      </span>
                    </div>
                    <p className="account-balance">
                      {formatMoney(acc.balance, acc.currency)}
                    </p>
                    <p className="account-id-text">{shortId(acc.id)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="two-col-grid">
            <section className="card" aria-labelledby="recent-deposits-title">
              <div className="card-header">
                <h2 id="recent-deposits-title" className="card-title">
                  Recent Deposit Requests
                </h2>
                <Link to="/add-money" className="card-link">
                  View all →
                </Link>
              </div>

              {deposits.length === 0 ? (
                <div className="empty-state">
                  <p>No deposit requests submitted yet.</p>
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="recent-deposits-title"
                  className="table-wrapper"
                >
                  <table
                    className="data-table"
                    style={{
                      "--label-2": '"Status"',
                      "--label-3": '"Date"',
                    }}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Amount</th>
                        <th scope="col">Status</th>
                        <th scope="col">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deposits.slice(0, 5).map((dep) => {
                        const cur =
                          accountCurrencyMap[String(dep.account)] || "INR";
                        return (
                          <tr key={dep.id}>
                            <th scope="row" className="mono">
                              {formatMoney(dep.amount, cur)}
                            </th>
                            <td>
                              <span
                                className={`status-pill ${getStatusClass(
                                  dep.status
                                )}`}
                              >
                                {dep.status}
                              </span>
                            </td>
                            <td className="muted small">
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

            <section className="card" aria-labelledby="recent-txns-title">
              <div className="card-header">
                <h2 id="recent-txns-title" className="card-title">
                  Recent Transactions
                </h2>
                <Link to="/transactions" className="card-link">
                  View history →
                </Link>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state">
                  <p>No transactions yet.</p>
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby="recent-txns-title"
                  className="table-wrapper"
                >
                  <table
                    className="data-table"
                    style={{
                      "--label-2": '"Amount"',
                      "--label-3": '"Status"',
                    }}
                  >
                    <thead>
                      <tr>
                        <th scope="col">Type</th>
                        <th scope="col">Amount</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.slice(0, 5).map((txn) => {
                        const isSent = myAccountIds.has(String(txn.fromAccount));
                        const isReceived = myAccountIds.has(
                          String(txn.toAccount)
                        );
                        const cur =
                          accountCurrencyMap[String(txn.fromAccount)] ||
                          accountCurrencyMap[String(txn.toAccount)] ||
                          "INR";
                        const label =
                          isSent && isReceived
                            ? "SELF"
                            : isSent
                              ? "SENT"
                              : "RECEIVED";

                        return (
                          <tr key={txn.id}>
                            <th scope="row">{label}</th>
                            <td
                              className={
                                label === "SENT"
                                  ? "amount-debit"
                                  : "amount-credit"
                              }
                            >
                              {label === "SENT" ? "− " : "+ "}
                              {formatMoney(txn.amount, cur)}
                            </td>
                            <td>
                              <span
                                className={`status-pill ${getStatusClass(
                                  txn.status
                                )}`}
                              >
                                {txn.status}
                              </span>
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
        </>
      )}
    </div>
  );
};

export default UserDashboard;
