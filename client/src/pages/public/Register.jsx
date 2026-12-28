import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import "../../styles/public.css";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const NAME_REGEX = /^[a-zA-Z\s'.-]+$/;
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const EyeIcon = ({ open }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {open ? (
      <path
        d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-11-8-11-8a21.77 21.77 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 4c7 0 11 8 11 8a21.8 21.8 0 01-2.16 3.19M1 1l22 22"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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

const Register = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const validateField = (field, value, currentPassword = password) => {
    if (field === "name") {
      const trimmed = value.trim();
      if (!trimmed) return "Full name is required.";
      if (trimmed.length < 2 || trimmed.length > 50 || !NAME_REGEX.test(trimmed)) {
        return "Name must be 2–50 characters (letters, spaces, ', ., -).";
      }
      return "";
    }
    if (field === "email") {
      const trimmed = value.trim();
      if (!trimmed) return "Email is required.";
      if (!EMAIL_REGEX.test(trimmed)) return "Please enter a valid email address.";
      return "";
    }
    if (field === "password") {
      if (!value) return "Password is required.";
      if (!PASSWORD_REGEX.test(value)) {
        return "Min 8 chars with uppercase, lowercase, number, and special (@$!%*?&).";
      }
      return "";
    }
    if (field === "confirmPassword") {
      if (!value) return "Please confirm your password.";
      if (value !== currentPassword) return "Passwords do not match.";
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
      const message = validateField(
        field,
        value,
        field === "password" ? value : password
      );
      if (!message) setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (field === "password" && errors.confirmPassword && confirmPassword === value) {
      setErrors((prev) => ({ ...prev, confirmPassword: "" }));
    }
    if (apiError) setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    const nextErrors = {
      name: validateField("name", name),
      email: validateField("email", email),
      password: validateField("password", password),
      confirmPassword: validateField("confirmPassword", confirmPassword, password),
    };
    setErrors(nextErrors);

    if (nextErrors.name) {
      nameRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }
    if (nextErrors.confirmPassword) {
      confirmRef.current?.focus();
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    setSubmitting(true);
    try {
      await api.post("/auth/register", {
        name: name.trim(),
        email: normalizedEmail,
        password,
        confirmPassword,
      });

      navigate("/login", {
        replace: true,
        state: { registered: true, email: normalizedEmail },
      });
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          "Unable to create account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-card" aria-labelledby="register-heading">
        <div className="auth-header">
          <h1 id="register-heading" className="auth-title">
            Create your account
          </h1>
          <p className="auth-subtitle">
            Start with ZENTRIX. We&apos;ll send a welcome confirmation to your email.
          </p>
        </div>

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
            <label htmlFor="register-name">Full name</label>
            <input
              ref={nameRef}
              id="register-name"
              name="name"
              type="text"
              className="field-input"
              autoComplete="name"
              enterKeyHint="next"
              value={name}
              onChange={(e) => handleChange("name", e.target.value, setName)}
              onBlur={() => handleBlur("name", name)}
              aria-invalid={errors.name ? "true" : undefined}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              required
            />
            {errors.name && (
              <p id="register-name-error" className="field-error">
                {errors.name}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="register-email">Email address</label>
            <input
              ref={emailRef}
              id="register-email"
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
              aria-describedby={errors.email ? "register-email-error" : undefined}
              required
            />
            {errors.email && (
              <p id="register-email-error" className="field-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="register-password">Password</label>
            <div className="password-wrap">
              <input
                ref={passwordRef}
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                className="field-input"
                autoComplete="new-password"
                minLength={8}
                enterKeyHint="next"
                value={password}
                onChange={(e) =>
                  handleChange("password", e.target.value, setPassword)
                }
                onBlur={() => handleBlur("password", password)}
                aria-invalid={errors.password ? "true" : undefined}
                aria-describedby={
                  errors.password
                    ? "register-password-error register-password-hint"
                    : "register-password-hint"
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
            <p id="register-password-hint" className="field-hint">
              8+ characters with uppercase, lowercase, number, and symbol (@$!%*?&amp;).
            </p>
            {errors.password && (
              <p id="register-password-error" className="field-error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="register-confirm-password">Confirm password</label>
            <div className="password-wrap">
              <input
                ref={confirmRef}
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirm ? "text" : "password"}
                className="field-input"
                autoComplete="new-password"
                enterKeyHint="done"
                value={confirmPassword}
                onChange={(e) =>
                  handleChange(
                    "confirmPassword",
                    e.target.value,
                    setConfirmPassword
                  )
                }
                onBlur={() => handleBlur("confirmPassword", confirmPassword)}
                aria-invalid={errors.confirmPassword ? "true" : undefined}
                aria-describedby={
                  errors.confirmPassword ? "register-confirm-error" : undefined
                }
                required
              />
              <button
                type="button"
                className="password-toggle"
                aria-pressed={showConfirm}
                aria-label={
                  showConfirm ? "Hide confirm password" : "Show confirm password"
                }
                onClick={() => setShowConfirm((prev) => !prev)}
              >
                <EyeIcon open={showConfirm} />
              </button>
            </div>
            {errors.confirmPassword && (
              <p id="register-confirm-error" className="field-error">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="btn-primary auth-submit"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </section>
    </div>
  );
};

export default Register;
