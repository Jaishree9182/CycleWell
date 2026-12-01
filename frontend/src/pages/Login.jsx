import React, { useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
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
    <div className="auth-shell">
      <Navbar />
      <main className="auth-page">
        <div className="auth-split">
          <aside className="auth-aside" aria-hidden="true">
            <div>
              <div className="auth-aside-floral">
                <svg viewBox="0 0 112 92" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M56 12C46 32 46 56 56 76C66 56 66 32 56 12Z" fill="#F8DCD5" stroke="#D9A6A8" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M56 76C36 72 22 56 18 36C34 39 48 54 56 76Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M56 76C76 72 90 56 94 36C78 39 64 54 56 76Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="M56 76C40 81 20 78 10 66C25 63 42 68 56 76Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M56 76C72 81 92 78 102 66C87 63 70 68 56 76Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
              </div>
              <span className="auth-aside-eyebrow">CycleWell</span>
              <h2 className="auth-aside-title">
                A calmer rhythm starts with quiet daily awareness.
              </h2>
              <p className="auth-aside-copy">
                Return to your personal cycle overview, symptom reflections, and phase-aware wellness guidance.
              </p>
            </div>

            <ul className="auth-aside-highlights">
              <li>
                <span className="auth-aside-dot" />
                Track cycle phases and patterns clearly
              </li>
              <li>
                <span className="auth-aside-dot auth-aside-dot-sage" />
                Review phase-aware nutrition and lifestyle notes
              </li>
              <li>
                <span className="auth-aside-dot" />
                Export clean clinician-ready summaries anytime
              </li>
            </ul>
          </aside>

          <section className="auth-card" aria-labelledby="login-heading">
            <header className="auth-header">
              <div className="auth-brand">
                <span className="auth-brand-icon" aria-hidden="true">
                  <svg viewBox="0 0 28 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14 2.5C11.4 7.5 11.4 13.8 14 18.5C16.6 13.8 16.6 7.5 14 2.5Z" fill="#F8DCD5" stroke="#D9A6A8" strokeWidth="1.35" strokeLinejoin="round" />
                    <path d="M14 18.5C9.2 17.6 5.8 13.5 5 8.2C9 9 12.1 12.6 14 18.5Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.35" strokeLinejoin="round" />
                    <path d="M14 18.5C18.8 17.6 22.2 13.5 23 8.2C19 9 15.9 12.6 14 18.5Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.35" strokeLinejoin="round" />
                    <path d="M14 18.5C10.2 19.7 5.5 19 2.8 15.8C6.6 15 10.5 16.2 14 18.5Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.2" strokeLinejoin="round" />
                    <path d="M14 18.5C17.8 19.7 22.5 19 25.2 15.8C21.4 15 17.5 16.2 14 18.5Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.2" strokeLinejoin="round" />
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
        </div>
      </main>
    </div>
  );
}

export default Login;
