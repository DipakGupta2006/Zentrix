import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  EyeIcon,
  KeyIcon,
  LockIcon,
  MailIcon,
  ShieldCheckIcon,
} from "../../components/Icons";
import "../../styles/public.css";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser, setAccessToken } = useAuth();

  const [email, setEmail] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const registeredNotice = location.state?.registered
    ? "Account created successfully! Check your email and sign in below."
    : "";

  const validateField = (field, value) => {
    if (field === "email") {
      const trimmed = value.trim();
      if (!trimmed) return "Email is required.";
      if (!EMAIL_REGEX.test(trimmed)) return "Please enter a valid email address.";
      return "";
    }
    if (field === "password") {
      if (!value) return "Password is required.";
      return "";
    }
    return "";
  };

  const handleBlur = (field, value) => {
    if (!value) return;
    const message = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: message }));
  };

  const handleChange = (field, value, setter) => {
    setter(value);
    if (errors[field]) {
      const message = validateField(field, value);
      if (!message) setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    const nextErrors = {
      email: validateField("email", email),
      password: validateField("password", password),
    };
    setErrors(nextErrors);

    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      const { user, accessToken } = response.data;
      setAccessToken(accessToken);
      setUser(user);

      navigate(user?.role === "ADMIN" ? "/admin" : "/dashboard", {
        replace: true,
      });
    } catch (error) {
      setApiError(
        error.response?.data?.message || "Unable to log in. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-aside" aria-label="Security highlights">
          <div>
            <span className="auth-aside-kicker">
              <ShieldCheckIcon size={15} />
              ZENTRIX Vault Access
            </span>
            <h2>Welcome back to your private ledger.</h2>
            <p>
              Sign in with your verified credentials to manage multi-currency
              accounts, request deposits, and send ACID-safe transfers.
            </p>
          </div>

          <ul className="auth-aside-points">
            <li>
              <span className="aside-icon" aria-hidden="true">
                <LockIcon size={14} />
              </span>
              <span>HttpOnly rotating refresh tokens protect every session.</span>
            </li>
            <li>
              <span className="aside-icon" aria-hidden="true">
                <KeyIcon size={14} />
              </span>
              <span>Role-based routing separates member &amp; admin consoles.</span>
            </li>
            <li>
              <span className="aside-icon" aria-hidden="true">
                <MailIcon size={14} />
              </span>
              <span>Instant Brevo email alerts on every critical activity.</span>
            </li>
          </ul>
        </aside>

        <section className="auth-card" aria-labelledby="login-heading">
          <div className="auth-header">
            <h1 id="login-heading" className="auth-title">
              Sign in
            </h1>
            <p className="auth-subtitle">
              Enter your email and password to open your workspace.
            </p>
          </div>

          {registeredNotice && (
            <div className="banner is-success" role="status" aria-live="polite">
              <CheckCircleIcon size={17} />
              <span>{registeredNotice}</span>
            </div>
          )}

          {apiError && (
            <div className="banner is-error" role="alert" aria-live="assertive">
              <AlertCircleIcon size={17} />
              <span>{apiError}</span>
            </div>
          )}

          <form
            className="auth-form"
            method="POST"
            onSubmit={handleSubmit}
            noValidate
          >
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                className="field-input"
                placeholder="you@example.com"
                autoComplete="username"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="none"
                enterKeyHint="next"
                value={email}
                onChange={(e) => handleChange("email", e.target.value, setEmail)}
                onBlur={() => handleBlur("email", email)}
                aria-invalid={errors.email ? "true" : undefined}
                aria-describedby={errors.email ? "login-email-error" : undefined}
                required
              />
              {errors.email && (
                <p id="login-email-error" className="field-error">
                  <AlertCircleIcon size={14} />
                  <span>{errors.email}</span>
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="password-wrap">
                <input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="field-input"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) =>
                    handleChange("password", e.target.value, setPassword)
                  }
                  onBlur={() => handleBlur("password", password)}
                  aria-invalid={errors.password ? "true" : undefined}
                  aria-describedby={
                    errors.password ? "login-password-error" : undefined
                  }
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  <EyeIcon open={showPassword} size={18} />
                </button>
              </div>
              {errors.password && (
                <p id="login-password-error" className="field-error">
                  <AlertCircleIcon size={14} />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="btn-primary auth-submit"
              disabled={submitting}
              aria-busy={submitting}
            >
              <span>{submitting ? "Verifying credentials..." : "Sign in to ZENTRIX"}</span>
              {!submitting && <ArrowRightIcon size={16} />}
            </button>
          </form>

          <p className="auth-footer">
            New to ZENTRIX? <Link to="/register">Open an account</Link>
          </p>
        </section>
      </div>
    </div>
  );
};

export default Login;
