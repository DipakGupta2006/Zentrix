import { useId, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import api from "../api/axiosInstance";
import { useAuth } from "../context/AuthContext";
import useResponsiveNavbar from "../hooks/useResponsiveNavbar";
import {
  ArrowLeftRightIcon,
  HistoryIcon,
  HomeIcon,
  InboxIcon,
  LogOutIcon,
  LogoMarkIcon,
  MenuIcon,
  PlusCircleIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "./Icons";
import "../styles/navbar.css";

const USER_LINKS = [
  { to: "/dashboard", label: "Dashboard", shortLabel: "Home", end: true, Icon: HomeIcon },
  { to: "/accounts", label: "Accounts", shortLabel: "Accounts", Icon: WalletIcon },
  { to: "/add-money", label: "Add Money", shortLabel: "Add", Icon: PlusCircleIcon },
  { to: "/transfer", label: "Transfer", shortLabel: "Send", Icon: ArrowLeftRightIcon },
  { to: "/transactions", label: "History", shortLabel: "History", Icon: HistoryIcon },
];

const ADMIN_LINKS = [
  { to: "/admin", label: "Overview", shortLabel: "Overview", end: true, Icon: ShieldCheckIcon },
  { to: "/admin/deposits", label: "Approval Queue", shortLabel: "Approvals", Icon: InboxIcon },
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
    <>
      <header ref={headerRef} className="site-header">
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>

        <div ref={innerRef} className="header-inner">
          <Link to={isAdmin ? "/admin" : "/dashboard"} className="site-logo">
            <span className="logo-mark" aria-hidden="true">
              <LogoMarkIcon size={18} />
            </span>
            <span className="logo-wordmark">ZENTRIX</span>
            <span className={`role-badge${isAdmin ? " is-admin" : ""}`}>
              {isAdmin ? "Admin" : "Private"}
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
              <MenuIcon size={18} />
              <span>Account</span>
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
                <span className="nav-user-meta">
                  <span className="nav-user-name">{displayName}</span>
                  <span className="nav-user-role">
                    {isAdmin ? "Administrator" : "Member"}
                  </span>
                </span>
              </li>

              <li>
                <button
                  type="button"
                  className="logout-button"
                  onClick={handleLogout}
                >
                  <LogOutIcon size={15} />
                  <span>Log out</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <nav className="mobile-dock" aria-label="Quick navigation">
        {links.map(({ to, shortLabel, end, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className="mobile-dock-link"
          >
            <Icon size={20} />
            <span>{shortLabel}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
};

export default AppNavbar;
