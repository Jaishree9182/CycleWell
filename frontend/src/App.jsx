import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CycleProvider } from './context/CycleContext';
import { DailyLogProvider } from './context/DailyLogContext';
import { ScoreProvider } from './context/ScoreContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Cycles from './pages/Cycles';
import DailyLog from './pages/DailyLog';
import HealthEducation from './pages/HealthEducation';
import ConditionMode from './pages/ConditionMode';
import DoctorReports from './pages/DoctorReports';
import WellnessGuidance from './pages/WellnessGuidance';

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
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/cycles" element={<Cycles />} />
        <Route path="/daily-log" element={<DailyLog />} />
        <Route path="/conditions" element={<ConditionMode />} />
        <Route path="/wellness-guidance" element={<WellnessGuidance />} />
        <Route path="/health-education" element={<HealthEducation />} />
        <Route path="/doctor-reports" element={<DoctorReports />} />
      </Route>

      {/* Public Landing & Auth Fallback at Root */}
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
            <LandingPage />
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
            <ScoreProvider>
              <AppRoutes />
            </ScoreProvider>
          </DailyLogProvider>
        </CycleProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
