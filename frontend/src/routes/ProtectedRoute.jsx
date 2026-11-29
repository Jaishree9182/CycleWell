import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Route guard component protecting private views
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="welcome-container" role="status" aria-label="Loading authentication">
        <div className="welcome-card" style={{ maxWidth: '360px', padding: '2rem' }}>
          <div className="status-badge loading" style={{ margin: '0 auto' }}>
            <span className="status-dot"></span>
            Checking session...
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect to /login and preserve current intended location
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children ? children : <Outlet />;
}
