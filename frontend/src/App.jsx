import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CycleProvider } from './context/CycleContext';
import { DailyLogProvider } from './context/DailyLogContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Cycles from './pages/Cycles';
import DailyLog from './pages/DailyLog';
import { getHealthStatus } from './services/api';

/**
 * Adapter wrapper for Shreya's Login page
 */
function LoginPageWrapper() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLoginSubmit = async (credentials) => {
    await login(credentials);
    const destination = location.state?.from?.pathname || '/dashboard';
    navigate(destination, { replace: true });
  };

  const handleNavigate = (path) => {
    navigate(path);
  };

  return <Login onSubmit={handleLoginSubmit} onNavigate={handleNavigate} />;
}

/**
 * Adapter wrapper for Shreya's Register page
 */
function RegisterPageWrapper() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegisterSubmit = async (userData) => {
    await register(userData);
    navigate('/dashboard', { replace: true });
  };

  const handleNavigate = (path) => {
    navigate(path);
  };

  return <Register onSubmit={handleRegisterSubmit} onNavigate={handleNavigate} />;
}

/**
 * Temporary Dashboard placeholder for authenticated users
 * (Shreya will provide Dashboard.jsx in CW-03)
 */
function DashboardPlaceholder() {
  const { user, logout } = useAuth();
  const [backendStatus, setBackendStatus] = useState('loading');

  useEffect(() => {
    let isMounted = true;
    getHealthStatus()
      .then((data) => {
        if (isMounted) {
          setBackendStatus(data?.status === 'ok' ? 'connected' : 'unavailable');
        }
      })
      .catch(() => {
        if (isMounted) {
          setBackendStatus('unavailable');
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="welcome-container">
      <div className="welcome-card" style={{ maxWidth: '540px' }}>
        <h1 className="welcome-title">CycleWell Dashboard</h1>
        <p className="welcome-subtitle">
          Welcome back, <strong>{user?.name || 'User'}</strong>!
        </p>

        {/* Feature Navigation shortcuts */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', margin: '1.25rem 0' }}>
          <Link
            to="/cycles"
            style={{
              padding: '0.65rem 1.25rem',
              backgroundColor: '#fdf2f6',
              color: '#d84a75',
              border: '1px solid #f7d6e1',
              borderRadius: '0.5rem',
              fontWeight: 600,
              textDecoration: 'none',
              fontSize: '0.95rem',
            }}
          >
            Track Cycles →
          </Link>
          <Link
            to="/daily-log"
            style={{
              padding: '0.65rem 1.25rem',
              backgroundColor: '#fdf2f6',
              color: '#d84a75',
              border: '1px solid #f7d6e1',
              borderRadius: '0.5rem',
              fontWeight: 600,
              textDecoration: 'none',
              fontSize: '0.95rem',
            }}
          >
            Daily Check-In →
          </Link>
        </div>

        <div style={{ margin: '1rem 0', textAlign: 'left', background: '#faf7f8', padding: '1rem', borderRadius: '0.5rem', fontSize: '0.9rem' }}>
          <div><strong>Email:</strong> {user?.email}</div>
          {user?.cycleSettings && (
            <div style={{ marginTop: '0.5rem' }}>
              <strong>Cycle Settings:</strong> {user.cycleSettings.averageCycleLength} days cycle / {user.cycleSettings.averagePeriodLength} days period
            </div>
          )}
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          {backendStatus === 'loading' && (
            <div className="status-badge loading">
              <span className="status-dot"></span>
              Checking backend connection...
            </div>
          )}
          {backendStatus === 'connected' && (
            <div className="status-badge connected">
              <span className="status-dot"></span>
              Backend connected
            </div>
          )}
          {backendStatus === 'unavailable' && (
            <div className="status-badge unavailable">
              <span className="status-dot"></span>
              Backend unavailable
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={logout}
          style={{
            backgroundColor: '#d84a75',
            color: '#ffffff',
            border: 'none',
            borderRadius: '0.5rem',
            padding: '0.65rem 1.5rem',
            fontWeight: 600,
            cursor: 'pointer',
            fontSize: '0.95rem',
          }}
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}

/**
 * Root Router Component
 */
function AppRoutes() {
  const { isAuthenticated, loading } = useAuth();

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route
        path="/login"
        element={
          !loading && isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPageWrapper />
        }
      />
      <Route
        path="/register"
        element={
          !loading && isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPageWrapper />
        }
      />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPlaceholder />} />
        <Route path="/cycles" element={<Cycles />} />
        <Route path="/daily-log" element={<DailyLog />} />
      </Route>

      {/* Root Redirection */}
      <Route
        path="/"
        element={
          loading ? (
            <div className="welcome-container">
              <div className="status-badge loading">
                <span className="status-dot"></span>
                Loading...
              </div>
            </div>
          ) : isAuthenticated ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CycleProvider>
          <DailyLogProvider>
            <AppRoutes />
          </DailyLogProvider>
        </CycleProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
