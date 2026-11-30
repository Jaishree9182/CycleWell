import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCycles } from '../context/CycleContext';
import { useDailyLogs } from '../context/DailyLogContext';
import '../styles/Dashboard.css';

function formatDate(dateValue) {
  if (!dateValue) return 'Not available';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return 'Not available';
  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatLocalDateParam(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function calculateCycleDay(startDate) {
  if (!startDate) return null;
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return null;

  const now = new Date();
  const startLocal = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayLocal - startLocal) / (1000 * 60 * 60 * 24)) + 1;

  return diffDays >= 1 ? diffDays : null;
}

function formatSymptomLabel(symptom) {
  if (!symptom || typeof symptom !== 'string') return '';
  return symptom.replace(/_/g, ' ');
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const {
    activeCycle,
    loading: cyclesLoading,
    error: cyclesError,
  } = useCycles();
  const {
    logs,
    loading: logsLoading,
    error: logsError,
    fetchLogsByRange,
  } = useDailyLogs();

  useEffect(() => {
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 30);

    const startDate = formatLocalDateParam(start);
    const endDate = formatLocalDateParam(end);

    fetchLogsByRange({ startDate, endDate }).catch((err) => {
      console.error('Failed to fetch recent daily logs:', err);
    });
  }, [fetchLogsByRange]);

  const recentLogs = useMemo(() => {
    if (!Array.isArray(logs) || logs.length === 0) return [];
    return [...logs]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);
  }, [logs]);

  const currentCycleDay = activeCycle ? calculateCycleDay(activeCycle.startDate) : null;
  const hasValidPeriodLength =
    typeof activeCycle?.periodLength === 'number' &&
    Number.isFinite(activeCycle.periodLength) &&
    activeCycle.periodLength > 0;
  const periodDurationLabel = hasValidPeriodLength
    ? `${activeCycle.periodLength} ${activeCycle.periodLength === 1 ? 'Day' : 'Days'}`
    : 'Not available';

  const displayName = user?.name?.trim() || 'there';

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <header className="dashboard-nav">
          <Link to="/dashboard" className="dashboard-brand">
            <span className="dashboard-brand-dot" aria-hidden="true" />
            <span>CycleWell</span>
          </Link>

          <nav className="dashboard-nav-links" aria-label="Main navigation">
            <Link to="/dashboard" className="dashboard-nav-link active">
              Dashboard
            </Link>
            <Link to="/cycles" className="dashboard-nav-link">
              Cycles
            </Link>
            <Link to="/daily-log" className="dashboard-nav-link">
              Daily Log
            </Link>
            <button
              type="button"
              className="dashboard-signout-btn"
              onClick={logout}
            >
              Sign Out
            </button>
          </nav>
        </header>

        <section className="dashboard-welcome" aria-labelledby="dashboard-greeting">
          <div className="dashboard-welcome-text">
            <span className="dashboard-eyebrow">Your Wellness Space</span>
            <h1 id="dashboard-greeting" className="dashboard-greeting">
              Welcome back, {displayName}
            </h1>
            <p className="dashboard-wellness-note">
              Take a quiet moment to check in with your body, review your current cycle, and keep your daily wellness notes up to date.
            </p>
          </div>

          <div className="dashboard-quick-actions">
            <Link to="/daily-log" className="dashboard-action-primary">
              Log Today
            </Link>
            <Link to="/cycles" className="dashboard-action-secondary">
              Manage Cycles
            </Link>
          </div>
        </section>

        <section className="dashboard-card" aria-labelledby="cycle-overview-title">
          <div className="dashboard-card-header">
            <h2 id="cycle-overview-title" className="dashboard-section-title">
              Current Cycle Overview
            </h2>
            <span
              className={`dashboard-status-pill ${activeCycle ? 'active' : 'inactive'}`}
            >
              {activeCycle ? 'Active Cycle' : 'No Active Cycle'}
            </span>
          </div>

          {cyclesLoading && (
            <p className="dashboard-loading">Loading your cycle overview...</p>
          )}

          {!cyclesLoading && cyclesError && (
            <div className="dashboard-error" role="alert">
              {cyclesError}
            </div>
          )}

          {!cyclesLoading && !cyclesError && activeCycle && (
            <div className="dashboard-metrics-grid">
              <div className="dashboard-metric-card">
                <span className="dashboard-metric-label">Cycle Started</span>
                <span className="dashboard-metric-value">
                  {formatDate(activeCycle.startDate)}
                </span>
              </div>

              <div className="dashboard-metric-card">
                <span className="dashboard-metric-label">Current Cycle Day</span>
                <span className="dashboard-metric-value">
                  {currentCycleDay ? `Day ${currentCycleDay}` : 'Not available'}
                </span>
              </div>

              <div className="dashboard-metric-card">
                <span className="dashboard-metric-label">Period Duration</span>
                <span className="dashboard-metric-value">{periodDurationLabel}</span>
              </div>
            </div>
          )}

          {!cyclesLoading && !cyclesError && !activeCycle && (
            <div className="dashboard-empty-state">
              <p className="dashboard-empty-title">No active cycle recorded yet</p>
              <p className="dashboard-empty-text">
                Start tracking a cycle to see your start date, current cycle day, and period duration here.
              </p>
              <Link to="/cycles" className="dashboard-action-secondary">
                Start a Cycle
              </Link>
            </div>
          )}
        </section>

        <section className="dashboard-card" aria-labelledby="recent-logs-title">
          <div className="dashboard-card-header">
            <h2 id="recent-logs-title" className="dashboard-section-title">
              Recent Daily Logs
            </h2>
            <Link to="/daily-log" className="dashboard-section-link">
              View all logs
            </Link>
          </div>

          {logsLoading && (
            <p className="dashboard-loading">Loading recent daily logs...</p>
          )}

          {!logsLoading && logsError && (
            <div className="dashboard-error" role="alert">
              {logsError}
            </div>
          )}

          {!logsLoading && !logsError && recentLogs.length === 0 && (
            <div className="dashboard-empty-state">
              <p className="dashboard-empty-title">No daily logs yet</p>
              <p className="dashboard-empty-text">
                Record how you are feeling today—including mood, flow, and symptoms—to see your recent entries here.
              </p>
              <Link to="/daily-log" className="dashboard-action-primary">
                Add Daily Log
              </Link>
            </div>
          )}

          {!logsLoading && !logsError && recentLogs.length > 0 && (
            <ul className="dashboard-logs-list">
              {recentLogs.map((log) => {
                const symptomList = Array.isArray(log.symptoms) ? log.symptoms : [];
                return (
                  <li key={log._id || log.date} className="dashboard-log-item">
                    <div className="dashboard-log-top">
                      <span className="dashboard-log-date">{formatDate(log.date)}</span>
                      <div className="dashboard-log-badges">
                        {log.flow && (
                          <span className="dashboard-badge dashboard-badge-flow">
                            Flow: {log.flow}
                          </span>
                        )}
                        {log.mood && (
                          <span className="dashboard-badge dashboard-badge-mood">
                            Mood: {log.mood}
                          </span>
                        )}
                      </div>
                    </div>

                    {symptomList.length > 0 ? (
                      <div className="dashboard-symptoms-row" aria-label="Logged symptoms">
                        {symptomList.map((sym) => (
                          <span key={sym} className="dashboard-symptom-chip">
                            {formatSymptomLabel(sym)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="dashboard-log-muted">No symptoms logged</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
