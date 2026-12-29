import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  ArrowDownLeftIcon,
  ArrowLeftRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ClockIcon,
  ContactlessIcon,
  EmvChipIcon,
  HistoryIcon,
  InboxIcon,
  LogoMarkIcon,
  PlusCircleIcon,
  WalletIcon,
} from "../../components/Icons";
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

const getCardFinish = (currency) => {
  const c = String(currency || "INR").toLowerCase();
  if (c === "usd" || c === "eur" || c === "gbp") return `is-${c}`;
  return "is-inr";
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

  const totalPrimaryCurrency = primaryAccount
    ? totalsByCurrency[primaryAccount.currency] || 0
    : 0;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="page-kicker">Personal Vault</p>
          <h1 className="page-title">
            Welcome back, {user?.name || "Member"}
          </h1>
          <p className="page-subtitle">
            Live balances, virtual accounts, deposit requests, and verified
            ledger transfers in one view.
          </p>
        </div>

        <div className="header-actions">
          <Link to="/add-money" className="btn-secondary">
            <PlusCircleIcon size={16} />
            <span>Add Money</span>
          </Link>
          <Link to="/transfer" className="btn-primary">
            <ArrowLeftRightIcon size={16} />
            <span>Send Money</span>
          </Link>
        </div>
      </header>

      {error && (
        <div className="banner is-error" role="alert" aria-live="assertive">
          <AlertCircleIcon size={17} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          <span className="loader-spinner" aria-hidden="true" />
          <span>Syncing live ledger balances...</span>
        </div>
      ) : (
        <>
          <section className="quick-dock" aria-label="Quick actions">
            <Link to="/transfer" className="quick-tile is-primary">
              <span className="quick-tile-icon" aria-hidden="true">
                <ArrowLeftRightIcon size={18} />
              </span>
              <span className="quick-tile-text">
                <strong>Transfer</strong>
                <span>ACID peer transfer</span>
              </span>
            </Link>

            <Link to="/add-money" className="quick-tile">
              <span className="quick-tile-icon" aria-hidden="true">
                <PlusCircleIcon size={18} />
              </span>
              <span className="quick-tile-text">
                <strong>Add Money</strong>
                <span>Request deposit</span>
              </span>
            </Link>

            <Link to="/accounts" className="quick-tile">
              <span className="quick-tile-icon" aria-hidden="true">
                <WalletIcon size={18} />
              </span>
              <span className="quick-tile-text">
                <strong>Accounts</strong>
                <span>Manage currencies</span>
              </span>
            </Link>

            <Link to="/transactions" className="quick-tile">
              <span className="quick-tile-icon" aria-hidden="true">
                <HistoryIcon size={18} />
              </span>
              <span className="quick-tile-text">
                <strong>History</strong>
                <span>Full statement</span>
              </span>
            </Link>
          </section>

          <section className="kpi-grid" aria-label="Account summary">
            <article className="kpi-card is-accent">
              <div className="kpi-top">
                <p className="kpi-label">
                  {primaryAccount
                    ? `Total ${primaryAccount.currency} Balance`
                    : "Primary Balance"}
                </p>
                <span className="kpi-icon" aria-hidden="true">
                  <WalletIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">
                {primaryAccount
                  ? formatMoney(totalPrimaryCurrency, primaryAccount.currency)
                  : "₹0.00"}
              </p>
              <p className="kpi-note">Derived live from immutable ledger</p>
            </article>

            <article className="kpi-card">
              <div className="kpi-top">
                <p className="kpi-label">Open Accounts</p>
                <span className="kpi-icon" aria-hidden="true">
                  <WalletIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">{accounts.length}</p>
              <p className="kpi-note">
                {Object.keys(totalsByCurrency).join(" · ") || "None opened yet"}
              </p>
            </article>

            <article className="kpi-card">
              <div className="kpi-top">
                <p className="kpi-label">Pending Deposits</p>
                <span className="kpi-icon" aria-hidden="true">
                  <ClockIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">{pendingDepositsCount}</p>
              <p className="kpi-note">Awaiting admin review</p>
            </article>

            <article className="kpi-card">
              <div className="kpi-top">
                <p className="kpi-label">Transactions</p>
                <span className="kpi-icon" aria-hidden="true">
                  <HistoryIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">{transactions.length}</p>
              <p className="kpi-note">Sent, received &amp; deposits</p>
            </article>
          </section>

          <section className="card" aria-labelledby="dash-accounts-title">
            <div className="card-header">
              <h2 id="dash-accounts-title" className="card-title">
                Your Virtual Accounts
              </h2>
              <Link to="/accounts" className="card-link">
                <span>Manage accounts</span>
                <ArrowRightIcon size={15} />
              </Link>
            </div>

            {accounts.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon" aria-hidden="true">
                  <WalletIcon size={18} />
                </span>
                <p>You haven&apos;t created a bank account yet.</p>
                <Link to="/accounts" className="btn-primary">
                  Create your first account
                </Link>
              </div>
            ) : (
              <div className="account-grid">
                {accounts.map((acc) => (
                  <article key={acc.id} className="bank-card-wrap">
                    <div className={`bank-card ${getCardFinish(acc.currency)}`}>
                      <div className="bank-card-top">
                        <span className="bank-card-brand">
                          <LogoMarkIcon size={14} />
                          ZENTRIX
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
                        <span className="bank-card-currency">
                          {acc.currency}
                        </span>
                      </div>
                    </div>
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
                  <span>View all</span>
                  <ArrowRightIcon size={15} />
                </Link>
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
                              <span className="row-subtext mono">
                                {shortId(dep.account)}
                              </span>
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
                  <span>View history</span>
                  <ArrowRightIcon size={15} />
                </Link>
              </div>

              {transactions.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-icon" aria-hidden="true">
                    <HistoryIcon size={18} />
                  </span>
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
                            <th scope="row">
                              <span className="txn-type-cell">
                                <span
                                  className={`txn-dir-icon ${
                                    label === "SENT"
                                      ? "is-debit"
                                      : label === "SELF"
                                        ? "is-self"
                                        : "is-credit"
                                  }`}
                                  aria-hidden="true"
                                >
                                  {label === "SENT" ? (
                                    <ArrowUpRightIcon size={15} />
                                  ) : label === "SELF" ? (
                                    <ArrowLeftRightIcon size={14} />
                                  ) : (
                                    <ArrowDownLeftIcon size={15} />
                                  )}
                                </span>
                                <span>{label}</span>
                              </span>
                            </th>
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
