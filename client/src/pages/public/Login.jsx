import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import { useAuth } from "../../context/AuthContext";
import "../../styles/public.css";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const EyeIcon = ({ open }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {open ? (
      <>
        <path
          d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-11-8-11-8a21.77 21.77 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 4c7 0 11 8 11 8a21.8 21.8 0 01-2.16 3.19M1 1l22 22"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ) : (
      <>
        <path
          d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
      </>
    )}
  </svg>
);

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
    ? "Account created successfully! Check your email and log in below."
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
      <section className="auth-card" aria-labelledby="login-heading">
        <div className="auth-header">
          <h1 id="login-heading" className="auth-title">
            Welcome back
          </h1>
          <p className="auth-subtitle">
            Log in to access your ZENTRIX accounts and ledger.
          </p>
        </div>

        {registeredNotice && (
          <div className="banner is-success" role="status" aria-live="polite">
            {registeredNotice}
          </div>
        )}

        {apiError && (
          <div className="banner is-error" role="alert" aria-live="assertive">
            {apiError}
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
                {errors.email}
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
                <EyeIcon open={showPassword} />
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className="auth-footer">
          New to ZENTRIX? <Link to="/register">Open an account</Link>
        </p>
      </section>
    </div>
  );
};

export default Login;
