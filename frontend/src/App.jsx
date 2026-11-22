import React, { useState, useEffect } from 'react';
import { getHealthStatus } from './services/api';

function App() {
  const [backendStatus, setBackendStatus] = useState('loading'); // 'loading' | 'connected' | 'unavailable'

  useEffect(() => {
    let isMounted = true;

    getHealthStatus()
      .then((data) => {
        if (isMounted) {
          if (data && data.status === 'ok') {
            setBackendStatus('connected');
          } else {
            setBackendStatus('unavailable');
          }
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
      <div className="welcome-card">
        <h1 className="welcome-title">CycleWell</h1>
        <p className="welcome-subtitle">
          Personal wellness and cycle tracking designed for your everyday health.
        </p>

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
    </div>
  );
}

export default App;
