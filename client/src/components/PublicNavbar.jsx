import { useId, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useResponsiveNavbar from "../hooks/useResponsiveNavbar";
import "../styles/navbar.css";

const PublicNavbar = () => {
  const headerRef = useRef(null);
  const innerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const { user } = useAuth();
  const { closeMenu } = useResponsiveNavbar(headerRef, innerRef, menuRef);

  const dashboardPath = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <header ref={headerRef} className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div ref={innerRef} className="header-inner">
        <Link to="/" className="site-logo">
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
            <li>
              <NavLink to="/" end className="nav-link" onClick={closeMenu}>
                Home
              </NavLink>
            </li>
            <li>
              <a href="/#features" className="nav-link" onClick={closeMenu}>
                Features
              </a>
            </li>
            <li>
              <a href="/#security" className="nav-link" onClick={closeMenu}>
                Security
              </a>
            </li>
            <li className="nav-divider" aria-hidden="true" />
            {user ? (
              <li>
                <NavLink
                  to={dashboardPath}
                  className="nav-cta"
                  onClick={closeMenu}
                >
                  {user.role === "ADMIN" ? "Admin Panel" : "Dashboard"}
                </NavLink>
              </li>
            ) : (
              <>
                <li>
                  <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                    Log in
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    className="nav-cta"
                    onClick={closeMenu}
                  >
                    Open Account
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default PublicNavbar;
