import React, { useEffect, useRef, useState } from 'react';
import '../styles/AuthForm.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate login form fields.
 * @param {{ email: string, password: string }} values
 * @returns {{ email?: string, password?: string }}
 */
function validateLoginForm({ email, password }) {
  const errors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  return errors;
}

/**
 * Isolated submission placeholder until AuthContext / auth API service is connected.
 * @param {{ email: string, password: string }} _credentials
 * @returns {Promise<void>}
 */
async function submitLoginPlaceholder(_credentials) {
  // TODO (Integration - Jaishree): Replace with AuthContext login() or auth API call.
  throw new Error('Authentication service is not connected yet.');
}

function Login({ onSubmit, onNavigate, error = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState(error);
  const [isLoading, setIsLoading] = useState(false);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setApiError(error);
  }, [error]);

  const handleFieldChange = (field, value) => {
    if (field === 'email') {
      setEmail(value);
    } else if (field === 'password') {
      setPassword(value);
    }

    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }

    if (apiError) {
      setApiError('');
    }
  };

  const handleTogglePassword = () => {
    setShowPassword((prev) => !prev);
  };

  const handleRegisterNavigation = (event) => {
    if (typeof onNavigate === 'function') {
      event.preventDefault();
      onNavigate('/register');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    const trimmedEmail = email.trim();
    const validationErrors = validateLoginForm({
      email: trimmedEmail,
      password,
    });

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setEmail(trimmedEmail);
    setFieldErrors({});
    setApiError('');
    setIsLoading(true);

    try {
      const submitHandler =
        typeof onSubmit === 'function' ? onSubmit : submitLoginPlaceholder;
      await submitHandler({
        email: trimmedEmail,
        password,
      });
    } catch (err) {
      if (isMountedRef.current) {
        setApiError(
          err?.message || 'Unable to log in right now. Please try again.'
        );
      }
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-heading">
        <header className="auth-header">
          <div className="auth-brand">
            <span className="auth-brand-icon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21Z"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M12 7.5C13.9 9.7 15 11.4 15 13C15 14.6569 13.6569 16 12 16C10.3431 16 9 14.6569 9 13C9 11.4 10.1 9.7 12 7.5Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <span className="auth-brand-name">CycleWell</span>
          </div>

          <h1 id="login-heading" className="auth-heading">
            Welcome back
          </h1>
          <p className="auth-subtitle">
            Sign in to continue tracking your cycle and daily wellness.
          </p>
        </header>

        {apiError && (
          <div
            className="auth-api-error"
            role="alert"
            aria-live="assertive"
            data-testid="login-api-error"
          >
            <svg
              className="auth-api-error-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M12 8V12.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="16" r="1" fill="currentColor" />
            </svg>
            <span>{apiError}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="login-email" className="auth-label">
              Email address
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              className={`auth-input${fieldErrors.email ? ' auth-input-error' : ''}`}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => handleFieldChange('email', e.target.value)}
              disabled={isLoading}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={
                fieldErrors.email ? 'login-email-error' : undefined
              }
              required
            />
            {fieldErrors.email && (
              <p
                id="login-email-error"
                className="auth-field-error"
                role="alert"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="login-password" className="auth-label">
              Password
            </label>
            <div className="auth-password-wrapper">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className={`auth-input auth-password-input${
                  fieldErrors.password ? ' auth-input-error' : ''
                }`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                disabled={isLoading}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'login-password-error' : undefined
                }
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={handleTogglePassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                disabled={isLoading}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.password && (
              <p
                id="login-password-error"
                className="auth-field-error"
                role="alert"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={isLoading}
          >
            {isLoading && <span className="auth-spinner" aria-hidden="true" />}
            <span>{isLoading ? 'Logging in...' : 'Log in'}</span>
          </button>
        </form>

        <footer className="auth-footer">
          Don&apos;t have an account?{' '}
          <a
            href="/register"
            className="auth-link"
            onClick={handleRegisterNavigation}
          >
            Create account
          </a>
        </footer>
      </section>
    </main>
  );
}

export default Login;
