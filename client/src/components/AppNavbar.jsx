import { useId, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import api from "../api/axiosInstance";
import { useAuth } from "../context/AuthContext";
import useResponsiveNavbar from "../hooks/useResponsiveNavbar";
import "../styles/navbar.css";

const USER_LINKS = [
  { to: "/dashboard", label: "Dashboard", end: true },
  { to: "/accounts", label: "Accounts" },
  { to: "/add-money", label: "Add Money" },
  { to: "/transfer", label: "Transfer" },
  { to: "/transactions", label: "History" },
];

const ADMIN_LINKS = [
  { to: "/admin", label: "Admin", end: true },
  { to: "/admin/deposits", label: "Deposit Requests" },
];

const AppNavbar = () => {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const navigate = useNavigate();
  const { user, setUser, setAccessToken } = useAuth();
  const { closeMenu } = useResponsiveNavbar(headerRef, innerRef, menuRef);

  const isAdmin = user?.role === "ADMIN";
  const links = isAdmin ? ADMIN_LINKS : USER_LINKS;
  const displayName = user?.name || (isAdmin ? "Bank Admin" : "Account");
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const handleLogout = async () => {
    closeMenu();
    try {
      await api.post("/auth/logout", {}, { withCredentials: true });
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setUser(null);
      setAccessToken("");
      navigate("/login", { replace: true });
    }
  };

  return (
    <header ref={headerRef} className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div ref={innerRef} className="header-inner">
        <Link to={isAdmin ? "/admin" : "/dashboard"} className="site-logo">
          <span className="logo-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 6h16L6 18h14"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span>ZENTRIX</span>
          <span className={`role-badge${isAdmin ? " is-admin" : ""}`}>
            {isAdmin ? "Admin" : "Personal"}
          </span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <button
            className="menu-button"
            type="button"
            popoverTarget={menuId}
            popoverTargetAction="toggle"
            aria-controls={menuId}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 7h16M4 12h16M4 17h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span>Menu</span>
          </button>

          <ul ref={menuRef} id={menuId} className="site-menu" popover="auto">
            {links.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className="nav-link"
                  onClick={closeMenu}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}

            <li className="nav-divider" aria-hidden="true" />

            <li className="nav-account">
              <span className="nav-avatar" aria-hidden="true">
                {initials || "U"}
              </span>
              <span className="nav-user-name">{displayName}</span>
            </li>

            <li>
              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Log out
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default AppNavbar;
