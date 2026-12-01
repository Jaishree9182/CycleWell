import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../styles/Navbar.css';

const AUTH_NAV_ITEMS = [
  {
    to: '/dashboard',
    label: 'Home',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.5 9.5L10 3.8L16.5 9.5V16.2C16.5 16.75 16.05 17.2 15.5 17.2H4.5C3.95 17.2 3.5 16.75 3.5 16.2V9.5Z" />
        <path d="M8 17.2V11.8H12V17.2" />
      </svg>
    ),
  },
  {
    to: '/cycles',
    label: 'Cycles',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="4.5" width="13" height="12" rx="2" />
        <path d="M6.8 2.8V5.5M13.2 2.8V5.5M3.5 8.4H16.5" />
      </svg>
    ),
  },
  {
    to: '/daily-log',
    label: 'Daily Log',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13.5 3.5L16.5 6.5L7.2 15.8H4.2V12.8L13.5 3.5Z" />
      </svg>
    ),
  },
  {
    to: '/wellness-guidance',
    label: 'Wellness',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M16.2 3.8C11.4 3.8 7.2 6.4 5.8 11.2C5.3 12.9 5.5 14.6 6.2 15.9C7.5 16.6 9.2 16.8 10.9 16.3C15.7 14.9 16.2 9.5 16.2 3.8Z" />
        <path d="M5.8 16.2C8.2 13.4 11 10.6 14.2 7.8" />
      </svg>
    ),
  },
  {
    to: '/conditions',
    label: 'Health Preferences',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 16.5C10 16.5 3.8 12.4 3.8 7.9C3.8 5.8 5.4 4.2 7.3 4.2C8.4 4.2 9.5 4.8 10 5.7C10.5 4.8 11.6 4.2 12.7 4.2C14.6 4.2 16.2 5.8 16.2 7.9C16.2 12.4 10 16.5 10 16.5Z" />
      </svg>
    ),
  },
  {
    to: '/health-education',
    label: 'Health Education',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3.2 4.8H8.4C9.2 4.8 10 5.5 10 6.3V15.8C10 15 9.2 14.3 8.4 14.3H3.2V4.8Z" />
        <path d="M16.8 4.8H11.6C10.8 4.8 10 5.5 10 6.3V15.8C10 15 10.8 14.3 11.6 14.3H16.8V4.8Z" />
      </svg>
    ),
  },
  {
    to: '/doctor-reports',
    label: 'Doctor Reports',
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5.5 3.2H12L15.2 6.4V16.2C15.2 16.75 14.75 17.2 14.2 17.2H5.5C4.95 17.2 4.5 16.75 4.5 16.2V4.2C4.5 3.65 4.95 3.2 5.5 3.2Z" />
        <path d="M7.5 10.4H12.2M7.5 13.4H10.8" />
      </svg>
    ),
  },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile menu when route or hash changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const userInitial = user?.name?.trim()?.[0]?.toUpperCase() || null;

  return (
    <header className="cw-navbar-wrap">
      <div className="cw-navbar-inner">
        <Link to={isAuthenticated ? '/dashboard' : '/'} className="cw-navbar-brand">
          <span className="cw-navbar-logo" aria-hidden="true">
            <svg viewBox="0 0 28 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2.5C11.4 7.5 11.4 13.8 14 18.5C16.6 13.8 16.6 7.5 14 2.5Z" fill="#F8DCD5" stroke="#D9A6A8" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M14 18.5C9.2 17.6 5.8 13.5 5 8.2C9 9 12.1 12.6 14 18.5Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M14 18.5C18.8 17.6 22.2 13.5 23 8.2C19 9 15.9 12.6 14 18.5Z" fill="#FFF1EF" stroke="#D9A6A8" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M14 18.5C10.2 19.7 5.5 19 2.8 15.8C6.6 15 10.5 16.2 14 18.5Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.15" strokeLinejoin="round" />
              <path d="M14 18.5C17.8 19.7 22.5 19 25.2 15.8C21.4 15 17.5 16.2 14 18.5Z" fill="#E5EDE3" stroke="#85A187" strokeWidth="1.15" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="cw-navbar-wordmark">CycleWell</span>
        </Link>

        {/* Centered Desktop Navigation */}
        {isAuthenticated ? (
          <nav className="cw-navbar-links" aria-label="Main navigation">
            {AUTH_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `cw-navbar-link${isActive ? ' active' : ''}`
                }
              >
                <span className="cw-navbar-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        ) : (
          <nav className="cw-navbar-links cw-navbar-links-public" aria-label="Public navigation">
            <Link
              to="/"
              className={`cw-navbar-link${
                location.pathname === '/' && !location.hash ? ' active' : ''
              }`}
            >
              Home
            </Link>
            <a
              href="/#about"
              className={`cw-navbar-link${location.hash === '#about' ? ' active' : ''}`}
            >
              About
            </a>
            <a
              href="/#features"
              className={`cw-navbar-link${location.hash === '#features' ? ' active' : ''}`}
            >
              Features
            </a>
          </nav>
        )}

        {/* Right Actions */}
        <div className="cw-navbar-actions">
          {isAuthenticated ? (
            <>
              {userInitial && (
                <span className="cw-navbar-avatar" title={user?.name} aria-hidden="true">
                  {userInitial}
                </span>
              )}
              <button
                type="button"
                className="cw-navbar-signout"
                onClick={logout}
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="cw-navbar-public-auth">
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `cw-navbar-link${isActive ? ' active' : ''}`
                }
              >
                Sign In
              </NavLink>
              <Link to="/register" className="cw-navbar-cta">
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            className="cw-navbar-toggle"
            aria-expanded={menuOpen}
            aria-controls="cw-mobile-nav-drawer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M5 5L17 17M17 5L5 17" />
              </svg>
            ) : (
              <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3.5 6.5H18.5M3.5 11H18.5M3.5 15.5H18.5" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Slide-Down Panel */}
      {menuOpen && (
        <div id="cw-mobile-nav-drawer" className="cw-navbar-drawer">
          {isAuthenticated ? (
            <>
              <nav className="cw-navbar-mobile-links" aria-label="Mobile navigation">
                {AUTH_NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `cw-navbar-mobile-link${isActive ? ' active' : ''}`
                    }
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="cw-navbar-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="cw-navbar-mobile-footer">
                {user?.name && (
                  <span className="cw-navbar-mobile-user">Signed in as {user.name}</span>
                )}
                <button
                  type="button"
                  className="cw-navbar-signout"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                >
                  Sign Out
                </button>
              </div>
            </>
          ) : (
            <nav className="cw-navbar-mobile-links" aria-label="Mobile public navigation">
              <Link
                to="/"
                className="cw-navbar-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                Home
              </Link>
              <a
                href="/#about"
                className="cw-navbar-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                About
              </a>
              <a
                href="/#features"
                className="cw-navbar-mobile-link"
                onClick={() => setMenuOpen(false)}
              >
                Features
              </a>
              <div className="cw-navbar-mobile-footer">
                <Link
                  to="/login"
                  className="cw-navbar-link"
                  onClick={() => setMenuOpen(false)}
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="cw-navbar-cta"
                  onClick={() => setMenuOpen(false)}
                >
                  Get Started
                </Link>
              </div>
            </nav>
          )}
        </div>
      )}
    </header>
  );
}
