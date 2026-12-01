import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCycles } from '../context/CycleContext';
import { useDailyLogs } from '../context/DailyLogContext';
import { useScore } from '../context/ScoreContext';
import { getLifestyleGuidance } from '../services/api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import SmartReminders from '../components/SmartReminders';
import SeedCyclingShowcase from '../components/SeedCyclingShowcase';
import { resolveSeedRecommendation } from '../utils/seedRecommendations';
import {
  formatUtcDate,
  formatDaysRemaining,
  getConfidenceMeta,
  selectDashboardHighlightAnomaly,
} from '../utils/cycleInsights';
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
  const { user, token } = useAuth();
  const {
    activeCycle,
    loading: cyclesLoading,
    error: cyclesError,
    insights,
    insightsLoading,
    insightsError,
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

  const fetchGuidance = useCallback(async () => {
    if (!token) {
      setGuidance(null);
      setGuidanceLoading(false);
      return;
    }

    setGuidanceLoading(true);
    try {
      const response = await getLifestyleGuidance(token);
      setGuidance(response?.data || null);
    } catch (err) {
      setGuidance(null);
    } finally {
      setGuidanceLoading(false);
    }
  }, [token]);

  const conditionsKey = Array.isArray(user?.healthPreferences?.conditions)
    ? user.healthPreferences.conditions.join(',')
    : '';

  useEffect(() => {
    fetchGuidance();
  }, [
    fetchGuidance,
    activeCycle?._id,
    activeCycle?.startDate,
    activeCycle?.periodLength,
    activeCycle?.isOngoing,
    logs.length,
    user?.cycleSettings?.averageCycleLength,
    user?.cycleSettings?.averagePeriodLength,
    user?.healthPreferences?.preferenceStatus,
    user?.healthPreferences?.updatedAt,
    conditionsKey,
  ]);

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

  // SVG score ring calculations from actual backend scoreData.score (0-100)
  const rawScore = Number(scoreData?.score ?? 0);
  const clampedScore = Number.isFinite(rawScore) ? Math.min(100, Math.max(0, rawScore)) : 0;
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - clampedScore / 100);

  // Cycle progress dots derived from actual activeCycle day and user's configured averageCycleLength
  const configuredCycleLength =
    typeof user?.cycleSettings?.averageCycleLength === 'number' &&
    user.cycleSettings.averageCycleLength >= 15
      ? user.cycleSettings.averageCycleLength
      : 28;
  const totalDots = 14;
  const filledDots =
    activeCycle && currentCycleDay
      ? Math.min(totalDots, Math.max(1, Math.round((currentCycleDay / configuredCycleLength) * totalDots)))
      : 0;

  const seedRecommendation = useMemo(
    () =>
      resolveSeedRecommendation({
        guidance,
        activeCycle,
        cyclesLoading,
        user,
      }),
    [guidance, activeCycle, cyclesLoading, user]
  );

  const cyclePrediction = insights?.prediction || null;
  const predictionConfidenceMeta = getConfidenceMeta(cyclePrediction?.confidence);
  const highlightAnomaly = selectDashboardHighlightAnomaly(insights?.anomalies);

  return (
    <>
      <Navbar />
      <div className="dashboard-page">
        <main className="dashboard-container">
          {/* Compact Welcome Header */}
          <section className="dashboard-welcome" aria-labelledby="dashboard-greeting">
            <div className="dashboard-welcome-text">
              <span className="dashboard-eyebrow">Your Wellness Space</span>
              <h1 id="dashboard-greeting" className="dashboard-greeting">
                Welcome back, {displayName}
              </h1>
              <p className="dashboard-wellness-note">
                Your personal hormonal wellness space.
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

          {/* Primary Row: Body Literacy Score & Current Cycle Overview */}
          <div className="dashboard-two-col">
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
                    <div className="score-ring-wrapper">
                      <svg className="score-ring-svg" viewBox="0 0 124 124" aria-hidden="true">
                        <defs>
                          <linearGradient id="scoreRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#F8DCD5" />
                            <stop offset="100%" stopColor="#D9A6A8" />
                          </linearGradient>
                        </defs>
                        <circle
                          className="score-ring-track"
                          cx="62"
                          cy="62"
                          r={ringRadius}
                        />
                        <circle
                          className="score-ring-progress"
                          cx="62"
                          cy="62"
                          r={ringRadius}
                          stroke="url(#scoreRingGrad)"
                          strokeDasharray={ringCircumference}
                          strokeDashoffset={ringOffset}
                        />
                      </svg>
                      <div className="score-ring-center">
                        <span className="score-value">{scoreData.score}</span>
                        <span className="score-total">/100</span>
                      </div>
                    </div>

                    <div className="score-recommendation-box">
                      <span className="score-rec-badge">{scoreData.tier}</span>
                      {scoreData.recommendation?.text ? (
                        <p className="score-rec-text">{scoreData.recommendation.text}</p>
                      ) : (
                        <p className="score-rec-text">
                          Keep logging regularly to understand your personal cycle rhythm.
                        </p>
                      )}
                    </div>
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
                        {scoreData.breakdown?.consistency?.daysExpected ?? 12} target days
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
                        Period ({scoreData.breakdown?.cycleAwareness?.periodCompletenessScore ?? 0}/10) &amp; notes ({scoreData.breakdown?.cycleAwareness?.notesScore ?? 0}/5)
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
                        {Math.round((scoreData.breakdown?.symptomAwareness?.observedRatio ?? 0) * 100)}% signals noted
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
                        {Math.round((scoreData.breakdown?.emotionalAwareness?.moodRatio ?? 0) * 100)}% mood check-ins
                      </span>
                    </div>
                  </div>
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
                <div className="dashboard-cycle-body">
                  <div className="dashboard-metrics-grid">
                    <div className="dashboard-metric-card">
                      <span className="dashboard-metric-label">Cycle Day</span>
                      <span className="dashboard-metric-value">
                        {currentCycleDay ? `Day ${currentCycleDay}` : 'Not available'}
                      </span>
                    </div>

                    <div className="dashboard-metric-card">
                      <span className="dashboard-metric-label">Current Phase</span>
                      <span className="dashboard-metric-value">
                        {guidance?.phase?.label || (guidanceLoading ? 'Loading...' : 'Not available')}
                      </span>
                    </div>

                    <div className="dashboard-metric-card">
                      <span className="dashboard-metric-label">Start Date</span>
                      <span className="dashboard-metric-value">
                        {formatDate(activeCycle.startDate)}
                      </span>
                    </div>

                    <div className="dashboard-metric-card">
                      <span className="dashboard-metric-label">Period Duration</span>
                      <span className="dashboard-metric-value">{periodDurationLabel}</span>
                    </div>
                  </div>

                  {currentCycleDay && (
                    <div className="dashboard-cycle-progress">
                      <div className="dashboard-cycle-dots" aria-hidden="true">
                        {Array.from({ length: totalDots }, (_, idx) => (
                          <span
                            key={idx}
                            className={`dashboard-cycle-dot${idx < filledDots ? ' filled' : ''}`}
                          />
                        ))}
                      </div>
                      <span className="dashboard-cycle-caption">
                        Cycle progress relative to your {configuredCycleLength}-day baseline
                      </span>
                    </div>
                  )}

                  {!insightsLoading && !insightsError && cyclePrediction && (
                    <div className="dashboard-cycle-prediction">
                      <div className="dashboard-cycle-prediction-head">
                        <span className="dashboard-metric-label">Next Period Estimate</span>
                        <span className={`dashboard-confidence-pill dashboard-confidence-${predictionConfidenceMeta.tone}`}>
                          {predictionConfidenceMeta.label}
                        </span>
                      </div>
                      {cyclePrediction.available ? (
                        <p className="dashboard-cycle-prediction-text">
                          <strong>{formatUtcDate(cyclePrediction.predictedNextStart)}</strong>
                          {cyclePrediction.estimatedWindow
                            ? ` (${formatUtcDate(cyclePrediction.estimatedWindow.startDate, { year: undefined })} – ${formatUtcDate(cyclePrediction.estimatedWindow.endDate, { year: undefined })})`
                            : ''}
                          {cyclePrediction.daysUntilNextStart !== null
                            ? ` · ${formatDaysRemaining(cyclePrediction.daysUntilNextStart)}`
                            : ''}
                        </p>
                      ) : (
                        <p className="dashboard-cycle-prediction-text">
                          {cyclePrediction.note}
                        </p>
                      )}
                    </div>
                  )}

                  {!insightsLoading && !insightsError && highlightAnomaly && (
                    <div
                      className={`dashboard-cycle-anomaly dashboard-anomaly-${
                        highlightAnomaly.severity === 'attention' ? 'attention' : 'info'
                      }`}
                    >
                      <span className="dashboard-cycle-anomaly-text">
                        <strong>{highlightAnomaly.title}:</strong> Review recent pattern details on Cycles.
                      </span>
                      <Link to="/cycles" className="dashboard-section-link">
                        View Cycles →
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {!cyclesLoading && !cyclesError && !activeCycle && (
                <div className="dashboard-empty-state">
                  <p className="dashboard-empty-title">No active cycle recorded yet</p>
                  <p className="dashboard-empty-text">
                    Start tracking a cycle to see your start date, current cycle day, and period duration here.
                  </p>
                  {!insightsLoading && !insightsError && highlightAnomaly && (
                    <p className="dashboard-cycle-anomaly-inline">
                      <strong>{highlightAnomaly.title}</strong> —{' '}
                      <Link to="/cycles" className="dashboard-inline-link">
                        Review on Cycles →
                      </Link>
                    </p>
                  )}
                  <Link to="/cycles" className="dashboard-action-secondary">
                    Start a Cycle
                  </Link>
                </div>
              )}
            </section>
          </div>

          {/* Secondary Row: Health Preferences & Wellness Guidance Preview */}
          <div className="dashboard-two-col">
            <section className="dashboard-card" aria-labelledby="conditions-card-title">
              <div className="dashboard-card-header">
                <h2 id="conditions-card-title" className="dashboard-section-title">
                  Health Preferences
                </h2>
                <Link to="/conditions" className="dashboard-section-link">
                  Edit Preferences →
                </Link>
              </div>

              {user?.healthPreferences?.preferenceStatus === 'SELECTED' &&
              Array.isArray(user.healthPreferences.conditions) &&
              user.healthPreferences.conditions.length > 0 ? (
                <div className="dashboard-pref-body">
                  <p className="dashboard-pref-subtitle">
                    Self-reported patterns:
                  </p>
                  <div className="dashboard-pref-chips">
                    {user.healthPreferences.conditions.map((c) => {
                      const labels = {
                        PCOS: 'PCOS',
                        IRREGULAR_CYCLES: 'Irregular cycles',
                        SEVERE_PMS: 'Severe PMS',
                      };
                      return (
                        <span key={c} className="dashboard-pref-chip">
                          {labels[c] || c}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ) : user?.healthPreferences?.preferenceStatus === 'NONE' ? (
                <p className="dashboard-pref-status">
                  Recorded: <em>None of these conditions</em>
                </p>
              ) : user?.healthPreferences?.preferenceStatus === 'PREFER_NOT_TO_SAY' ? (
                <p className="dashboard-pref-status">
                  Recorded: <em>Prefer not to say</em>
                </p>
              ) : (
                <div className="dashboard-pref-empty">
                  <p className="dashboard-pref-subtitle">
                    You have not set self-reported health preferences yet.
                  </p>
                  <Link to="/conditions" className="dashboard-action-secondary dashboard-pref-cta">
                    Set Health Preferences
                  </Link>
                </div>
              )}
            </section>

            <section className="dashboard-card dashboard-guidance-preview" aria-labelledby="guidance-preview-title">
              <div className="dashboard-card-header">
                <h2 id="guidance-preview-title" className="dashboard-section-title">
                  Your Wellness Guidance
                </h2>
                <span
                  className={`dashboard-status-pill ${
                    seedRecommendation.hasPhaseMatch ? 'guidance-estimated' : 'guidance-general'
                  }`}
                >
                  {guidance?.phase?.label || seedRecommendation.badgeLabel}
                </span>
              </div>

              <p className="dashboard-guidance-preview-text">
                {guidance?.phase?.confidenceNote ||
                  'View cycle-aware lifestyle suggestions, food recommendations, and symptom comfort ideas tailored to your tracking patterns.'}
              </p>

              <div className="dashboard-guidance-preview-footer">
                <Link to="/wellness-guidance" className="dashboard-action-secondary">
                  Explore Full Guidance →
                </Link>
              </div>
            </section>
          </div>

          {/* Seed Cycling Showcase (Consistent 4-Seed Grid across Dashboard & Wellness Guidance) */}
          <SeedCyclingShowcase
            seedRecommendation={seedRecommendation}
            loading={guidanceLoading || cyclesLoading}
            showExploreLink
          />

          {/* Care Row: Smart Reminders & Recent Daily Logs */}
          <div className="dashboard-two-col">
            <SmartReminders token={token} />

            <section className="dashboard-card" aria-labelledby="recent-logs-title">
              <div className="dashboard-card-header">
                <h2 id="recent-logs-title" className="dashboard-section-title">
                  Recent Daily Logs
                </h2>
                <Link to="/daily-log" className="dashboard-section-link">
                  View all logs →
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
                    Record how you feel today—including mood, flow, and symptoms—to see recent check-ins here.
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
                                {log.flow}
                              </span>
                            )}
                            {log.mood && (
                              <span className="dashboard-badge dashboard-badge-mood">
                                {log.mood}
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
        </main>
      </div>
      <Footer />
    </>
  );
}
