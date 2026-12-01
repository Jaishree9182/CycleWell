import React, { useState } from 'react';
import { useCycles } from '../context/CycleContext';
import { useScore } from '../context/ScoreContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
  formatUtcDate,
  formatDaysRemaining,
  getConfidenceMeta,
  computeAveragePeriodDuration,
} from '../utils/cycleInsights';
import '../styles/Cycles.css';

export default function Cycles() {
  const {
    cycles,
    activeCycle,
    loading,
    error: contextError,
    insights,
    insightsLoading,
    insightsError,
    fetchCycleInsights,
    createCycle,
    updateCycle,
    deleteCycle,
  } = useCycles();
  const { refreshScore } = useScore();

  // Form state
  const [startDate, setStartDate] = useState('');
  const [periodEndDate, setPeriodEndDate] = useState('');
  const [isOngoing, setIsOngoing] = useState(true);
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Status state
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit cycle setup
  const startEdit = (cycle) => {
    setEditingId(cycle._id);
    setStartDate(cycle.startDate ? cycle.startDate.slice(0, 10) : '');
    setPeriodEndDate(cycle.periodEndDate ? cycle.periodEndDate.slice(0, 10) : '');
    setIsOngoing(Boolean(cycle.isOngoing));
    setNotes(cycle.notes || '');
    setFormError('');
    setFormSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setStartDate('');
    setPeriodEndDate('');
    setIsOngoing(true);
    setNotes('');
    setFormError('');
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!startDate) {
      setFormError('Start date is required.');
      return;
    }

    if (periodEndDate && new Date(periodEndDate) < new Date(startDate)) {
      setFormError('Period end date cannot be before start date.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateCycle(editingId, {
          startDate,
          periodEndDate: periodEndDate || null,
          isOngoing,
          notes: notes.trim() || null,
        });
        setFormSuccess('Cycle updated successfully.');
        cancelEdit();
        refreshScore({ force: true }).catch(() => {});
      } else {
        await createCycle({
          startDate,
          periodEndDate: periodEndDate || null,
          isOngoing,
          notes: notes.trim() || null,
        });
        setFormSuccess('New cycle started successfully.');
        setStartDate('');
        setPeriodEndDate('');
        setNotes('');
        setIsOngoing(true);
        refreshScore({ force: true }).catch(() => {});
      }
    } catch (err) {
      setFormError(err.message || 'Failed to save cycle.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete handler
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this cycle entry?')) {
      try {
        await deleteCycle(id);
        setFormSuccess('Cycle deleted successfully.');
        refreshScore({ force: true }).catch(() => {});
      } catch (err) {
        setFormError(err.message || 'Failed to delete cycle.');
      }
    }
  };

  const prediction = insights?.prediction || null;
  const anomalies = Array.isArray(insights?.anomalies) ? insights.anomalies : [];
  const summaryStats = insights?.summaryStats || null;
  const confidenceMeta = getConfidenceMeta(prediction?.confidence);
  const avgPeriodLength = computeAveragePeriodDuration(cycles);
  const recentLengths = Array.isArray(prediction?.historyStats?.recentLengths)
    ? prediction.historyStats.recentLengths
    : [];

  return (
    <>
      <Navbar />
      <div className="app-page">
        <div className="app-container">

        {/* Global / Context Error */}
        {contextError && <div className="alert-box alert-error" role="alert">{contextError}</div>}
        {formError && <div className="alert-box alert-error" role="alert">{formError}</div>}
        {formSuccess && <div className="alert-box alert-success" role="status">{formSuccess}</div>}

        {/* Active Cycle Overview */}
        <section className="content-card active-banner" aria-labelledby="active-cycle-title">
          <div className="card-header-flex">
            <h2 id="active-cycle-title" className="section-title">Current Active Cycle</h2>
            {activeCycle ? (
              <span className="active-badge">Ongoing</span>
            ) : (
              <span className="cycle-sub-text">No ongoing cycle</span>
            )}
          </div>

          {activeCycle ? (
            <div className="cycle-grid">
              <div className="metric-box">
                <div className="metric-value">
                  {new Date(activeCycle.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </div>
                <div className="metric-label">Cycle Started</div>
              </div>
              <div className="metric-box">
                <div className="metric-value">
                  {activeCycle.periodLength ? `${activeCycle.periodLength} Days` : 'In Progress'}
                </div>
                <div className="metric-label">Period Duration</div>
              </div>
              <div className="metric-box">
                <div className="metric-value">
                  {Math.max(1, Math.round((new Date() - new Date(activeCycle.startDate)) / (1000 * 60 * 60 * 24)))}
                </div>
                <div className="metric-label">Current Cycle Day</div>
              </div>
            </div>
          ) : (
            <p className="cycle-sub-text">
              You do not have an ongoing cycle. Log the start of your period below to begin tracking.
            </p>
          )}
        </section>

        {/* CW-17 A & B: Next Cycle Prediction + Pattern Insights */}
        <div className="cycles-intelligence-grid">
          {/* A. Next Cycle Prediction Card */}
          <section className="content-card cycle-insight-card" aria-labelledby="prediction-card-title">
            <div className="card-header-flex">
              <h2 id="prediction-card-title" className="section-title">Next Cycle Prediction</h2>
              {!insightsLoading && !insightsError && prediction && (
                <span className={`confidence-pill confidence-${confidenceMeta.tone}`}>
                  {confidenceMeta.label}
                </span>
              )}
            </div>

            {insightsLoading ? (
              <p className="cycle-sub-text">Analyzing your cycle history for estimates...</p>
            ) : insightsError ? (
              <div className="alert-box alert-error insights-error-box" role="alert">
                <span>{insightsError}</span>
                <button
                  type="button"
                  className="btn-secondary insights-retry-btn"
                  onClick={() => fetchCycleInsights({ force: true })}
                >
                  Retry
                </button>
              </div>
            ) : !prediction ? (
              <p className="cycle-sub-text">
                Cycle prediction data is not available right now.
              </p>
            ) : prediction.available ? (
              <div className="insights-card-body">
                <div className="cycle-grid">
                  <div className="metric-box">
                    <div className="metric-value">
                      {formatUtcDate(prediction.predictedNextStart)}
                    </div>
                    <div className="metric-label">Estimated Next Period</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-value">
                      {prediction.estimatedWindow
                        ? `${formatUtcDate(prediction.estimatedWindow.startDate, { year: undefined })} – ${formatUtcDate(prediction.estimatedWindow.endDate, { year: undefined })}`
                        : 'Not available'}
                    </div>
                    <div className="metric-label">
                      Estimated Window (±{prediction.estimatedWindow?.marginDays ?? 0}d)
                    </div>
                  </div>
                  {prediction.daysUntilNextStart !== null && (
                    <div className="metric-box">
                      <div className="metric-value">
                        {formatDaysRemaining(prediction.daysUntilNextStart)}
                      </div>
                      <div className="metric-label">Timeline</div>
                    </div>
                  )}
                  <div className="metric-box">
                    <div className="metric-value">
                      {prediction.estimatedCycleLength
                        ? `${prediction.estimatedCycleLength} days`
                        : 'Not available'}
                    </div>
                    <div className="metric-label">Estimated Cycle Length</div>
                  </div>
                </div>

                {prediction.ovulationEstimate?.available && (
                  <div className="ovulation-info-box">
                    <strong>Informational Mid-Cycle Estimate:</strong>{' '}
                    {formatUtcDate(prediction.ovulationEstimate.windowStart, { year: undefined })}
                    {' – '}
                    {formatUtcDate(prediction.ovulationEstimate.windowEnd, { year: undefined })}{' '}
                    <span className="cycle-sub-text">
                      ({prediction.ovulationEstimate.note})
                    </span>
                  </div>
                )}

                <p className="insights-note">{prediction.note}</p>
                <p className="insights-disclaimer">{prediction.disclaimer}</p>
              </div>
            ) : (
              <div className="insights-paused-box">
                <p className="insights-paused-title">
                  {prediction.reason === 'irregular_or_pcos_preference'
                    ? 'Predictions paused for irregular or PCOS preferences'
                    : prediction.reason === 'cycle_extended'
                    ? 'Estimate paused while cycle is extended'
                    : prediction.reason === 'high_variability'
                    ? 'Predictions paused due to wide cycle variability'
                    : 'Not enough cycle history yet'}
                </p>
                <p className="insights-note">{prediction.note}</p>
                <p className="insights-disclaimer">{prediction.disclaimer}</p>
              </div>
            )}
          </section>

          {/* B. Cycle Pattern & Insights */}
          <section className="content-card cycle-insight-card" aria-labelledby="cycle-patterns-title">
            <div className="card-header-flex">
              <h2 id="cycle-patterns-title" className="section-title">Cycle Pattern &amp; Insights</h2>
              {summaryStats && (
                <span className="active-badge pattern-count-badge">
                  {summaryStats.totalRecordedCycles}{' '}
                  {summaryStats.totalRecordedCycles === 1 ? 'cycle' : 'cycles'} logged
                </span>
              )}
            </div>

            {insightsLoading ? (
              <p className="cycle-sub-text">Summarizing your cycle patterns...</p>
            ) : insightsError ? (
              <p className="cycle-sub-text">
                Pattern summary unavailable while insights could not be loaded.
              </p>
            ) : !summaryStats ? (
              <p className="cycle-sub-text">
                Start logging your cycle dates to view pattern trends here.
              </p>
            ) : (
              <div className="insights-card-body">
                <div className="cycle-grid">
                  <div className="metric-box">
                    <div className="metric-value">
                      {summaryStats.averageCycleLength !== null
                        ? `${summaryStats.averageCycleLength} days`
                        : 'Needs 2+ cycles'}
                    </div>
                    <div className="metric-label">Avg Cycle Length</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-value">
                      {avgPeriodLength !== null
                        ? `${avgPeriodLength} days`
                        : 'Not recorded'}
                    </div>
                    <div className="metric-label">Avg Period Length</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-value">
                      {summaryStats.variabilityRange !== null
                        ? `${summaryStats.variabilityRange} days`
                        : 'Needs 3+ cycles'}
                    </div>
                    <div className="metric-label">Cycle Variability</div>
                  </div>
                  <div className="metric-box">
                    <div className="metric-value">
                      {summaryStats.analyzedIntervals}
                    </div>
                    <div className="metric-label">Intervals Analyzed</div>
                  </div>
                </div>

                <div className="pattern-observations-box">
                  {recentLengths.length > 0 ? (
                    <p className="insights-note">
                      <strong>Recent intervals:</strong> {recentLengths.join('d, ')}d
                      {summaryStats.minCycleLength !== null &&
                      summaryStats.maxCycleLength !== null &&
                      summaryStats.analyzedIntervals >= 2
                        ? ` (range ${summaryStats.minCycleLength}–${summaryStats.maxCycleLength} days, weighted estimate ${summaryStats.weightedCycleLength} days).`
                        : '.'}
                    </p>
                  ) : (
                    <p className="insights-note">
                      Record at least two distinct period start dates so CycleWell can compute your cycle intervals and variability.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* C. Unusual Pattern Alerts */}
        <section className="content-card" aria-labelledby="cycle-anomalies-title">
          <div className="card-header-flex">
            <h2 id="cycle-anomalies-title" className="section-title">Unusual Pattern Notices</h2>
            {!insightsLoading && !insightsError && (
              <span
                className={`confidence-pill ${
                  anomalies.some((a) => a.severity === 'attention')
                    ? 'confidence-low'
                    : anomalies.length > 0
                    ? 'confidence-moderate'
                    : 'confidence-high'
                }`}
              >
                {anomalies.length === 0
                  ? 'No unusual patterns'
                  : `${anomalies.length} ${anomalies.length === 1 ? 'notice' : 'notices'}`}
              </span>
            )}
          </div>

          {insightsLoading ? (
            <p className="cycle-sub-text">Checking your recent cycles and daily logs...</p>
          ) : insightsError ? (
            <p className="cycle-sub-text">
              Unable to check pattern notices right now.
            </p>
          ) : anomalies.length === 0 ? (
            <div className="anomaly-empty-box">
              <p className="insights-note">
                No unusual cycle intervals, extended delays, prolonged bleeding, or consecutive heavy-flow entries were detected in your recent records.
              </p>
            </div>
          ) : (
            <div className="anomaly-list">
              {anomalies.map((alert) => (
                <article
                  key={alert.code}
                  className={`anomaly-card anomaly-${alert.severity === 'attention' ? 'attention' : 'info'}`}
                >
                  <div className="anomaly-card-head">
                    <h3 className="anomaly-title">{alert.title}</h3>
                    <span
                      className={`anomaly-severity-badge anomaly-badge-${
                        alert.severity === 'attention' ? 'attention' : 'info'
                      }`}
                    >
                      {alert.severity === 'attention' ? 'Worth Noting' : 'Pattern Info'}
                    </span>
                  </div>
                  <p className="anomaly-summary">{alert.summary}</p>
                  {alert.disclaimer && (
                    <p className="insights-disclaimer">{alert.disclaimer}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Create / Edit Form */}
        <section className="content-card" aria-labelledby="form-title">
          <h2 id="form-title" className="section-title cycles-section-gap">
            {editingId ? 'Edit Cycle Details' : 'Log New Cycle / Period'}
          </h2>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="cycle-start-date" className="form-label">
                  Cycle Start Date (Period Day 1) *
                </label>
                <input
                  id="cycle-start-date"
                  type="date"
                  className="form-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="period-end-date" className="form-label">
                  Period End Date (Optional)
                </label>
                <input
                  id="period-end-date"
                  type="date"
                  className="form-input"
                  value={periodEndDate}
                  onChange={(e) => setPeriodEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group cycles-checkbox-row">
              <label className="form-checkbox-label">
                <input
                  type="checkbox"
                  checked={isOngoing}
                  onChange={(e) => setIsOngoing(e.target.checked)}
                />
                Mark this cycle as ongoing / active
              </label>
            </div>

            <div className="form-group">
              <label htmlFor="cycle-notes" className="form-label">Notes (Optional)</label>
              <textarea
                id="cycle-notes"
                className="form-textarea"
                rows="2"
                placeholder="Symptoms, physical sensations, or observations..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="cycles-form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : editingId ? 'Update Cycle' : 'Start Cycle'}
              </button>
              {editingId && (
                <button type="button" className="btn-secondary" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* History List */}
        <section className="content-card" aria-labelledby="history-title">
          <h2 id="history-title" className="section-title cycles-section-gap">
            Cycle History
          </h2>

          {loading && cycles.length === 0 ? (
            <div className="empty-state">Loading cycles history...</div>
          ) : cycles.length === 0 ? (
            <div className="empty-state">No recorded cycles yet. Log your first cycle above!</div>
          ) : (
            cycles.map((item) => (
              <div key={item._id} className="cycle-item">
                <div className="cycle-meta">
                  <div className="cycle-date-text">
                    {new Date(item.startDate).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                    {item.endDate &&
                      ` – ${new Date(item.endDate).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}`}
                    {item.isOngoing && <span className="active-badge cycles-inline-badge">Active</span>}
                  </div>
                  <div className="cycle-sub-text">
                    {item.cycleLength ? `Length: ${item.cycleLength} days` : 'Length: In progress'}
                    {item.periodLength ? ` • Bleeding: ${item.periodLength} days` : ''}
                    {item.notes ? ` • ${item.notes}` : ''}
                  </div>
                </div>

                <div className="cycle-actions">
                  <button
                    type="button"
                    className="btn-edit-outline"
                    onClick={() => startEdit(item)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => handleDelete(item._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
        </div>
      </div>
      <Footer />
    </>
  );
}
