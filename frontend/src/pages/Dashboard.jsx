import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCycles } from '../context/CycleContext';
import { useDailyLogs } from '../context/DailyLogContext';
import { useScore } from '../context/ScoreContext';
import { getLifestyleGuidance } from '../services/api';
import LifestyleGuidance from '../components/LifestyleGuidance';
import SmartReminders from '../components/SmartReminders';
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
  const { user, token, logout } = useAuth();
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
  const {
    scoreData,
    loading: scoreLoading,
    error: scoreError,
    refreshScore,
  } = useScore();

  const [guidance, setGuidance] = useState(null);
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [guidanceError, setGuidanceError] = useState(null);

  const fetchGuidance = useCallback(async () => {
    if (!token) {
      setGuidance(null);
      setGuidanceError(null);
      setGuidanceLoading(false);
      return;
    }

    setGuidanceLoading(true);
    setGuidanceError(null);
    try {
      const response = await getLifestyleGuidance(token);
      setGuidance(response?.data || null);
    } catch (err) {
      setGuidanceError(err.message || 'Unable to load lifestyle guidance.');
    } finally {
      setGuidanceLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchGuidance();
  }, [fetchGuidance, activeCycle?._id, logs.length, user?.healthPreferences?.updatedAt]);

  // Load score on mount or when token changes
  useEffect(() => {
    refreshScore();
  }, [refreshScore]);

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
            <Link to="/conditions" className="dashboard-nav-link">
              Health Preferences
            </Link>
            <Link to="/health-education" className="dashboard-nav-link">
              Health Education
            </Link>
            <Link to="/doctor-reports" className="dashboard-nav-link">
              Doctor Reports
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
            <Link to="/conditions" className="dashboard-action-secondary">
              Health Preferences
            </Link>
          </div>
        </section>

        {/* Body Literacy Score Section */}
        <section className="dashboard-card" aria-labelledby="score-section-title">
          <div className="dashboard-card-header">
            <h2 id="score-section-title" className="dashboard-section-title">
              Body Literacy Score
            </h2>
            {scoreData && (
              <span className={`dashboard-status-pill ${scoreData.status === 'onboarding' ? 'onboarding' : 'active'}`}>
                {scoreData.status === 'onboarding' ? 'New Explorer' : scoreData.tier}
              </span>
            )}
          </div>

          {scoreLoading && (
            <p className="dashboard-loading">Calculating your Body Literacy Score...</p>
          )}

          {!scoreLoading && scoreError && (
            <div className="dashboard-error" role="alert">
              {scoreError}
            </div>
          )}

          {!scoreLoading && !scoreError && scoreData && (
            <div className="score-container">
              <div className="score-summary-row">
                <div className="score-main-gauge">
                  <div className="score-number-display">
                    <span className="score-value">{scoreData.score}</span>
                    <span className="score-total">/100</span>
                  </div>
                  <span className="score-tier-label">{scoreData.tier}</span>
                </div>

                {scoreData.recommendation?.text && (
                  <div className="score-recommendation-box">
                    <span className="score-rec-badge">Personalized Focus</span>
                    <p className="score-rec-text">{scoreData.recommendation.text}</p>
                  </div>
                )}
              </div>

              <div className="score-breakdown-grid">
                <div className="score-component-card">
                  <div className="score-comp-header">
                    <span className="score-comp-title">Tracking Consistency</span>
                    <span className="score-comp-points">
                      {scoreData.breakdown?.consistency?.score ?? 0}
                      <span className="score-comp-max"> / {scoreData.breakdown?.consistency?.max ?? 35}</span>
                    </span>
                  </div>
                  <div className="score-progress-bar">
                    <div
                      className="score-progress-fill consistency"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            ((scoreData.breakdown?.consistency?.score ?? 0) /
                              (scoreData.breakdown?.consistency?.max || 35)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="score-comp-sub">
                    {scoreData.breakdown?.consistency?.daysLogged ?? 0} of{' '}
                    {scoreData.breakdown?.consistency?.daysExpected ?? 12} target days in window
                  </span>
                </div>

                <div className="score-component-card">
                  <div className="score-comp-header">
                    <span className="score-comp-title">Cycle Awareness</span>
                    <span className="score-comp-points">
                      {scoreData.breakdown?.cycleAwareness?.score ?? 0}
                      <span className="score-comp-max"> / {scoreData.breakdown?.cycleAwareness?.max ?? 25}</span>
                    </span>
                  </div>
                  <div className="score-progress-bar">
                    <div
                      className="score-progress-fill cycle"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            ((scoreData.breakdown?.cycleAwareness?.score ?? 0) /
                              (scoreData.breakdown?.cycleAwareness?.max || 25)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="score-comp-sub">
                    Period completeness ({scoreData.breakdown?.cycleAwareness?.periodCompletenessScore ?? 0}/10) & notes ({scoreData.breakdown?.cycleAwareness?.notesScore ?? 0}/5)
                  </span>
                </div>

                <div className="score-component-card">
                  <div className="score-comp-header">
                    <span className="score-comp-title">Physical Observation</span>
                    <span className="score-comp-points">
                      {scoreData.breakdown?.symptomAwareness?.score ?? 0}
                      <span className="score-comp-max"> / {scoreData.breakdown?.symptomAwareness?.max ?? 20}</span>
                    </span>
                  </div>
                  <div className="score-progress-bar">
                    <div
                      className="score-progress-fill symptoms"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            ((scoreData.breakdown?.symptomAwareness?.score ?? 0) /
                              (scoreData.breakdown?.symptomAwareness?.max || 20)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="score-comp-sub">
                    {Math.round((scoreData.breakdown?.symptomAwareness?.observedRatio ?? 0) * 100)}% physical signals noted (target: 40%)
                  </span>
                </div>

                <div className="score-component-card">
                  <div className="score-comp-header">
                    <span className="score-comp-title">Emotional Awareness</span>
                    <span className="score-comp-points">
                      {scoreData.breakdown?.emotionalAwareness?.score ?? 0}
                      <span className="score-comp-max"> / {scoreData.breakdown?.emotionalAwareness?.max ?? 20}</span>
                    </span>
                  </div>
                  <div className="score-progress-bar">
                    <div
                      className="score-progress-fill mood"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            ((scoreData.breakdown?.emotionalAwareness?.score ?? 0) /
                              (scoreData.breakdown?.emotionalAwareness?.max || 20)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <span className="score-comp-sub">
                    {Math.round((scoreData.breakdown?.emotionalAwareness?.moodRatio ?? 0) * 100)}% mood check-ins (target: 50%)
                  </span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Health Preferences Overview Section */}
        <section className="dashboard-card" aria-labelledby="conditions-card-title">
          <div className="dashboard-card-header">
            <h2 id="conditions-card-title" className="dashboard-section-title">
              Health Preferences
            </h2>
            <Link to="/conditions" className="dashboard-action-link" style={{ fontSize: '0.85rem', fontWeight: 600, color: '#d84a75', textDecoration: 'none' }}>
              Edit Preferences →
            </Link>
          </div>

          {user?.healthPreferences?.preferenceStatus === 'SELECTED' &&
          Array.isArray(user.healthPreferences.conditions) &&
          user.healthPreferences.conditions.length > 0 ? (
            <div>
              <p style={{ fontSize: '0.9rem', color: '#6b5a64', margin: '0 0 0.75rem 0' }}>
                Self-reported patterns:
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {user.healthPreferences.conditions.map((c) => {
                  const labels = {
                    PCOS: 'PCOS',
                    IRREGULAR_CYCLES: 'Irregular cycles',
                    SEVERE_PMS: 'Severe PMS',
                  };
                  return (
                    <span
                      key={c}
                      style={{
                        padding: '0.35rem 0.85rem',
                        backgroundColor: '#fdf2f6',
                        border: '1px solid #f8c8d8',
                        borderRadius: '9999px',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        color: '#d84a75',
                      }}
                    >
                      {labels[c] || c}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : user?.healthPreferences?.preferenceStatus === 'NONE' ? (
            <p style={{ fontSize: '0.9rem', color: '#6b5a64', margin: 0 }}>
              Recorded: <em>None of these conditions</em>
            </p>
          ) : user?.healthPreferences?.preferenceStatus === 'PREFER_NOT_TO_SAY' ? (
            <p style={{ fontSize: '0.9rem', color: '#6b5a64', margin: 0 }}>
              Recorded: <em>Prefer not to say</em>
            </p>
          ) : (
            <div>
              <p style={{ fontSize: '0.9rem', color: '#6b5a64', margin: '0 0 0.75rem 0' }}>
                You have not set self-reported health preferences yet.
              </p>
              <Link to="/conditions" className="dashboard-action-secondary" style={{ display: 'inline-block' }}>
                Set Health Preferences
              </Link>
            </div>
          )}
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

        <SmartReminders token={token} />

        <LifestyleGuidance
          guidance={guidance}
          loading={guidanceLoading}
          error={guidanceError}
          onRetry={fetchGuidance}
        />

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
