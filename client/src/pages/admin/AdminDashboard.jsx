import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  BuildingBankIcon,
  CheckCircleIcon,
  ClockIcon,
  InboxIcon,
  XCircleIcon,
} from "../../components/Icons";
import {
  formatDate,
  formatMoney,
  getAuthConfig,
  shortId,
} from "../../utils/format";
import "../../styles/public.css";
import "../../styles/app.css";

const AdminDashboard = () => {
  const { user, accessToken } = useAuth();
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    const fetchDeposits = async () => {
      try {
        const response = await api.get(
          "/deposits/admin",
          getAuthConfig(accessToken)
        );
        if (!active) return;
        setDeposits(response.data.deposits || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load admin overview."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDeposits();
    return () => {
      active = false;
    };
  }, [accessToken]);

  const pending = deposits.filter((d) => d.status === "PENDING");
  const approved = deposits.filter((d) => d.status === "APPROVED");
  const rejected = deposits.filter((d) => d.status === "REJECTED");

  const totalApprovedINR = approved
    .filter((d) => (d.account?.currency || "INR") === "INR")
    .reduce((sum, d) => sum + Number(d.amount || 0), 0);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="page-kicker">Administrator Console</p>
          <h1 className="page-title">Bank Reserve Overview</h1>
          <p className="page-subtitle">
            Welcome, {user?.name || "Bank Admin"} — monitor Maker-Checker
            deposit volume and review queued requests.
          </p>
        </div>

        <Link to="/admin/deposits" className="btn-primary">
          <InboxIcon size={16} />
          <span>Open Approval Queue</span>
          <ArrowRightIcon size={15} />
        </Link>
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
          <span>Loading reserve metrics...</span>
        </div>
      ) : (
        <>
          <section className="kpi-grid" aria-label="Deposit summary">
            <article className="kpi-card is-accent">
              <div className="kpi-top">
                <p className="kpi-label">Issued Deposits (INR)</p>
                <span className="kpi-icon" aria-hidden="true">
                  <BuildingBankIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">
                {formatMoney(totalApprovedINR, "INR")}
              </p>
              <p className="kpi-note">Credited from Bank Reserve ledger</p>
            </article>

            <article className="kpi-card">
              <div className="kpi-top">
                <p className="kpi-label">Pending Review</p>
                <span className="kpi-icon" aria-hidden="true">
                  <ClockIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">{pending.length}</p>
              <p className="kpi-note">Awaiting authorization</p>
            </article>

            <article className="kpi-card">
              <div className="kpi-top">
                <p className="kpi-label">Approved</p>
                <span className="kpi-icon" aria-hidden="true">
                  <CheckCircleIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">{approved.length}</p>
              <p className="kpi-note">Total credited requests</p>
            </article>

            <article className="kpi-card">
              <div className="kpi-top">
                <p className="kpi-label">Rejected</p>
                <span className="kpi-icon" aria-hidden="true">
                  <XCircleIcon size={16} />
                </span>
              </div>
              <p className="kpi-value">{rejected.length}</p>
              <p className="kpi-note">No ledger debit issued</p>
            </article>
          </section>

          <section className="card" aria-labelledby="admin-pending-title">
            <div className="card-header">
              <h2 id="admin-pending-title" className="card-title">
                Latest Pending Requests ({pending.length})
              </h2>
              <Link to="/admin/deposits" className="card-link">
                <span>Review all</span>
                <ArrowRightIcon size={15} />
              </Link>
            </div>

            {pending.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state-icon" aria-hidden="true">
                  <CheckCircleIcon size={18} />
                </span>
                <p>All caught up — no pending deposit requests right now.</p>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="admin-pending-title"
                className="table-wrapper"
              >
                <table
                  className="data-table"
                  style={{
                    "--label-2": '"Account"',
                    "--label-3": '"Amount"',
                    "--label-4": '"Note"',
                    "--label-5": '"Requested"',
                  }}
                >
                  <thead>
                    <tr>
                      <th scope="col">Customer</th>
                      <th scope="col">Account</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Note</th>
                      <th scope="col">Requested</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pending.slice(0, 5).map((dep) => {
                      const cur = dep.account?.currency || "INR";
                      const accId = dep.account?._id || dep.account;
                      return (
                        <tr key={dep.id}>
                          <th scope="row">
                            {dep.user?.name || shortId(dep.user)}
                            {dep.user?.email && (
                              <span className="row-subtext">
                                {dep.user.email}
                              </span>
                            )}
                          </th>
                          <td className="mono small">
                            {cur} · {shortId(accId)}
                          </td>
                          <td className="amount-credit">
                            {formatMoney(dep.amount, cur)}
                          </td>
                          <td className="muted small">{dep.userNote || "—"}</td>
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
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
