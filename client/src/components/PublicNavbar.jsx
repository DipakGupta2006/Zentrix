import { useId, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import useResponsiveNavbar from "../hooks/useResponsiveNavbar";
import { ArrowRightIcon, LogoMarkIcon, MenuIcon } from "./Icons";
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
            <LogoMarkIcon size={18} />
          </span>
          <span className="logo-wordmark">ZENTRIX</span>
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
            <span>Menu</span>
          </button>

          <ul ref={menuRef} id={menuId} className="site-menu" popover="auto">
            <li>
              <NavLink to="/" end className="nav-link" onClick={closeMenu}>
                Overview
              </NavLink>
            </li>
            <li>
              <a href="/#features" className="nav-link" onClick={closeMenu}>
                Architecture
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
                  {user.role === "ADMIN" ? "Admin Console" : "Open Dashboard"}
                  <ArrowRightIcon size={15} />
                </NavLink>
              </li>
            ) : (
              <>
                <li>
                  <NavLink to="/login" className="nav-link" onClick={closeMenu}>
                    Sign in
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    className="nav-cta"
                    onClick={closeMenu}
                  >
                    Open Account
                    <ArrowRightIcon size={15} />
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
