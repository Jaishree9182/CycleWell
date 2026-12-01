import React, { useEffect, useRef, useState } from 'react';
import Navbar from '../components/Navbar';
import '../styles/AuthForm.css';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

/**
 * Validate registration form fields.
 * @param {{ fullName: string, email: string, password: string, confirmPassword: string }} values
 * @returns {{ fullName?: string, email?: string, password?: string, confirmPassword?: string }}
 */
function validateRegisterForm({ fullName, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (!trimmedName) {
    errors.fullName = 'Full name cannot contain only whitespace.';
  }

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Confirm password is required.';
  } else if (password && confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

/**
 * Isolated submission placeholder until AuthContext / auth API service is connected.
 * @param {{ fullName: string, email: string, password: string }} _userData
 * @returns {Promise<void>}
 */
async function submitRegisterPlaceholder(_userData) {
  // TODO (Integration - Jaishree): Replace with AuthContext register() or auth API call.
  // Note: Backend /api/auth/register expects { name, email, password } where name = userData.fullName.
  throw new Error('Authentication service is not connected yet.');
}

function Register({ onSubmit, onNavigate, error = '' }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    switch (field) {
      case 'fullName':
        setFullName(value);
        break;
      case 'email':
        setEmail(value);
        break;
      case 'password':
        setPassword(value);
        break;
      case 'confirmPassword':
        setConfirmPassword(value);
        break;
      default:
        break;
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

  const handleToggleConfirmPassword = () => {
    setShowConfirmPassword((prev) => !prev);
  };

  const handleLoginNavigation = (event) => {
    if (typeof onNavigate === 'function') {
      event.preventDefault();
      onNavigate('/login');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    const validationErrors = validateRegisterForm({
      fullName,
      email,
      password,
      confirmPassword,
    });

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    setFullName(trimmedName);
    setEmail(trimmedEmail);
    setFieldErrors({});
    setApiError('');
    setIsLoading(true);

    try {
      const submitHandler =
        typeof onSubmit === 'function' ? onSubmit : submitRegisterPlaceholder;
      await submitHandler({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      });
    } catch (err) {
      if (isMountedRef.current) {
        setApiError(
          err?.message || 'Unable to create your account right now. Please try again.'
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
              <span className="auth-aside-eyebrow">Begin with Calm</span>
              <h2 className="auth-aside-title">
                Understand your phases. Honor your everyday wellbeing.
              </h2>
              <p className="auth-aside-copy">
                Create your private wellness journal for tracking menstrual cycles, symptoms, and supportive daily care.
              </p>
            </div>

            <ul className="auth-aside-highlights">
              <li>
                <span className="auth-aside-dot" />
                Simple cycle &amp; symptom tracking
              </li>
              <li>
                <span className="auth-aside-dot auth-aside-dot-sage" />
                Optional PCOS &amp; endometriosis preferences
              </li>
              <li>
                <span className="auth-aside-dot" />
                Evidence-informed guides &amp; doctor reports
              </li>
            </ul>
          </aside>

          <section className="auth-card" aria-labelledby="register-heading">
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

              <h1 id="register-heading" className="auth-heading">
                Create Account
              </h1>
              <p className="auth-subtitle">
                Start tracking your menstrual cycle and personal wellness in one place.
              </p>
            </header>

        {apiError && (
          <div
            className="auth-api-error"
            role="alert"
            aria-live="assertive"
            data-testid="register-api-error"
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
            <label htmlFor="register-full-name" className="auth-label">
              Full name
            </label>
            <input
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              className={`auth-input${fieldErrors.fullName ? ' auth-input-error' : ''}`}
              placeholder="Jane Doe"
              value={fullName}
              onChange={(e) => handleFieldChange('fullName', e.target.value)}
              disabled={isLoading}
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={
                fieldErrors.fullName ? 'register-full-name-error' : undefined
              }
              required
            />
            {fieldErrors.fullName && (
              <p
                id="register-full-name-error"
                className="auth-field-error"
                role="alert"
              >
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="register-email" className="auth-label">
              Email address
            </label>
            <input
              id="register-email"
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
                fieldErrors.email ? 'register-email-error' : undefined
              }
              required
            />
            {fieldErrors.email && (
              <p
                id="register-email-error"
                className="auth-field-error"
                role="alert"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="register-password" className="auth-label">
              Password
            </label>
            <div className="auth-password-wrapper">
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={`auth-input auth-password-input${
                  fieldErrors.password ? ' auth-input-error' : ''
                }`}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => handleFieldChange('password', e.target.value)}
                disabled={isLoading}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'register-password-error' : undefined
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
                id="register-password-error"
                className="auth-field-error"
                role="alert"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="register-confirm-password" className="auth-label">
              Confirm password
            </label>
            <div className="auth-password-wrapper">
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className={`auth-input auth-password-input${
                  fieldErrors.confirmPassword ? ' auth-input-error' : ''
                }`}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) =>
                  handleFieldChange('confirmPassword', e.target.value)
                }
                disabled={isLoading}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword
                    ? 'register-confirm-password-error'
                    : undefined
                }
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={handleToggleConfirmPassword}
                aria-label={
                  showConfirmPassword
                    ? 'Hide confirm password'
                    : 'Show confirm password'
                }
                aria-pressed={showConfirmPassword}
                disabled={isLoading}
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p
                id="register-confirm-password-error"
                className="auth-field-error"
                role="alert"
              >
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={isLoading}
          >
            {isLoading && <span className="auth-spinner" aria-hidden="true" />}
            <span>{isLoading ? 'Registering...' : 'Register'}</span>
          </button>
        </form>

            <footer className="auth-footer">
              Already have an account?{' '}
              <a
                href="/login"
                className="auth-link"
                onClick={handleLoginNavigation}
              >
                Log in
              </a>
            </footer>
          </section>
        </div>
      </main>
    </div>
  );
}

export default Register;
