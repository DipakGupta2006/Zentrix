import { useEffect, useRef, useState } from "react";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  InboxIcon,
  RefreshIcon,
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

const TABS = ["ALL", "PENDING", "APPROVED", "REJECTED"];

const getStatusClass = (status) => {
  if (status === "APPROVED") return "is-success";
  if (status === "PENDING") return "is-pending";
  return "is-danger";
};

const DepositRequests = () => {
  const { accessToken } = useAuth();
  const [selectedTab, setSelectedTab] = useState("PENDING");
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Native <dialog> state for reject reason
  const rejectDialogRef = useRef(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [adminReason, setAdminReason] = useState("");

  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;

    const fetchDeposits = async () => {
      try {
        const query = selectedTab === "ALL" ? "" : `?status=${selectedTab}`;
        const response = await api.get(
          `/deposits/admin${query}`,
          getAuthConfig(accessToken)
        );
        if (!active) return;
        setDeposits(response.data.deposits || []);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(
          err.response?.data?.message || "Unable to load deposit requests."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDeposits();
    return () => {
      active = false;
    };
  }, [accessToken, selectedTab, refreshKey]);

  const loadDeposits = () => {
    setLoading(true);
    setError("");
    setRefreshKey((k) => k + 1);
  };

  const handleTabChange = (tab) => {
    if (tab === selectedTab) return;
    setLoading(true);
    setError("");
    setSelectedTab(tab);
  };

  const handleApprove = async (dep) => {
    setError("");
    setSuccess("");
    setBusyId(dep.id);
    try {
      await api.patch(
        `/deposits/admin/${dep.id}/approve`,
        {},
        getAuthConfig(accessToken)
      );
      setSuccess(
        `Approved ${formatMoney(
          dep.amount,
          dep.account?.currency || "INR"
        )} for ${dep.user?.name || "customer"}.`
      );
      await loadDeposits();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to approve deposit request."
      );
    } finally {
      setBusyId("");
    }
  };

  const openRejectDialog = (dep) => {
    setRejectTarget(dep);
    setAdminReason("");
    rejectDialogRef.current?.showModal();
  };

  const handleDialogClose = () => {
    const dialog = rejectDialogRef.current;
    if (dialog) dialog.returnValue = "";
    setRejectTarget(null);
    setAdminReason("");
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;

    const target = rejectTarget;
    const reason = adminReason.trim();

    setError("");
    setSuccess("");
    setBusyId(target.id);
    rejectDialogRef.current?.close("confirm");

    try {
      await api.patch(
        `/deposits/admin/${target.id}/reject`,
        { adminReason: reason },
        getAuthConfig(accessToken)
      );
      setSuccess(
        `Rejected deposit request for ${target.user?.name || "customer"}.`
      );
      await loadDeposits();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to reject deposit request."
      );
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="page-kicker">Maker-Checker Queue</p>
          <h1 className="page-title">Deposit Requests</h1>
          <p className="page-subtitle">
            Approve credits from the Bank Reserve account via atomic ledger
            pairs, or reject with an auditable reason.
          </p>
        </div>

        <button
          type="button"
          className="btn-sm"
          onClick={loadDeposits}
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

      <div className="filter-bar">
        <div className="filter-tabs" role="group" aria-label="Filter by status">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              className="filter-tab"
              aria-pressed={selectedTab === tab}
              onClick={() => handleTabChange(tab)}
            >
              {tab === "ALL"
                ? "All"
                : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="auth-loader" role="status" aria-live="polite">
          <span className="loader-spinner" aria-hidden="true" />
          <span>Loading deposit queue...</span>
        </div>
      ) : deposits.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              <InboxIcon size={18} />
            </span>
            <p>
              No {selectedTab === "ALL" ? "" : `${selectedTab.toLowerCase()} `}
              deposit requests found.
            </p>
          </div>
        </div>
      ) : (
        <section className="card" aria-label="Deposit requests queue">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="admin-deposits-caption"
            className="table-wrapper"
          >
            <table
              className="data-table"
              style={{
                "--label-2": '"Account"',
                "--label-3": '"Amount"',
                "--label-4": '"Status"',
                "--label-5": '"Details"',
                "--label-6": '"Date"',
                "--label-7": '"Actions"',
              }}
            >
              <caption id="admin-deposits-caption">
                Showing {deposits.length} request
                {deposits.length === 1 ? "" : "s"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Customer</th>
                  <th scope="col">Account</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                  <th scope="col">Details</th>
                  <th scope="col">Date</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {deposits.map((dep) => {
                  const cur = dep.account?.currency || "INR";
                  const accId = dep.account?._id || dep.account;
                  const isBusy = busyId === dep.id;

                  return (
                    <tr key={dep.id}>
                      <th scope="row">
                        {dep.user?.name || shortId(dep.user)}
                        {dep.user?.email && (
                          <span className="row-subtext">{dep.user.email}</span>
                        )}
                      </th>
                      <td className="mono small">
                        {cur} · {shortId(accId)}
                      </td>
                      <td className="amount-credit">
                        {formatMoney(dep.amount, cur)}
                      </td>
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
                        {dep.userNote || "—"}
                        {dep.adminReason && (
                          <span className="row-reason">
                            Reason: {dep.adminReason}
                          </span>
                        )}
                        {dep.reviewedBy?.name && (
                          <span className="row-subtext">
                            By: {dep.reviewedBy.name}
                          </span>
                        )}
                      </td>
                      <td className="small muted">
                        {formatDate(dep.createdAt)}
                      </td>
                      <td>
                        {dep.status === "PENDING" ? (
                          <div className="action-row">
                            <button
                              type="button"
                              className="btn-sm is-approve"
                              disabled={isBusy}
                              onClick={() => handleApprove(dep)}
                              aria-label={`Approve deposit of ${formatMoney(
                                dep.amount,
                                cur
                              )} for ${dep.user?.name || "customer"}`}
                            >
                              <CheckIcon size={14} />
                              <span>{isBusy ? "Working..." : "Approve"}</span>
                            </button>
                            <button
                              type="button"
                              className="btn-sm is-reject"
                              disabled={isBusy}
                              onClick={() => openRejectDialog(dep)}
                              aria-label={`Reject deposit of ${formatMoney(
                                dep.amount,
                                cur
                              )} for ${dep.user?.name || "customer"}`}
                            >
                              <XCircleIcon size={14} />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <span className="muted small">Processed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <dialog
        ref={rejectDialogRef}
        className="app-dialog"
        aria-labelledby="reject-dialog-title"
        onClose={handleDialogClose}
      >
        <h1 id="reject-dialog-title">Reject deposit request?</h1>
        <p>
          {rejectTarget
            ? `Rejecting ${formatMoney(
                rejectTarget.amount,
                rejectTarget.account?.currency || "INR"
              )} for ${
                rejectTarget.user?.name || "customer"
              }. No funds will be debited from Bank Reserve.`
            : "Provide an optional reason for rejecting this request."}
        </p>

        <form onSubmit={handleConfirmReject}>
          <div className="field">
            <label htmlFor="reject-reason">Reason (optional)</label>
            <textarea
              id="reject-reason"
              name="adminReason"
              maxLength={200}
              placeholder="e.g., Duplicate request or verification pending"
              className="field-textarea"
              value={adminReason}
              onChange={(e) => setAdminReason(e.target.value)}
            />
          </div>

          <div className="dialog-actions">
            <button
              type="button"
              className="btn-secondary"
              autoFocus
              onClick={() => rejectDialogRef.current?.close("cancel")}
            >
              Cancel
            </button>
            <button type="submit" className="btn-danger-solid">
              <XCircleIcon size={16} />
              <span>Confirm Reject</span>
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
};

export default DepositRequests;
