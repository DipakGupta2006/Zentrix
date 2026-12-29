import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const getHomePath = (user) => (user?.role === "ADMIN" ? "/admin" : "/dashboard");

const AuthLoader = () => (
  <div className="auth-loader" role="status" aria-live="polite">
    <span className="loader-spinner" aria-hidden="true" />
    <span>Restoring secure session...</span>
  </div>
);

export const ProtectedRoute = ({ allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return <AuthLoader />;
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePath(user)} replace />;
  }

  return <Outlet />;
};

export const GuestRoute = () => {
  const { user, loading } = useAuth();

  if (loading) return <AuthLoader />;
  if (user) return <Navigate to={getHomePath(user)} replace />;

  return <Outlet />;
};
