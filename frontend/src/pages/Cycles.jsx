import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCycles } from '../context/CycleContext';
import { useScore } from '../context/ScoreContext';
import '../styles/Cycles.css';

export default function Cycles() {
  const {
    cycles,
    activeCycle,
    loading,
    error: contextError,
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

  return (
    <div className="app-page">
      <div className="app-container">
        {/* Navigation Bar */}
        <header className="page-nav-bar">
          <Link to="/dashboard" className="nav-brand">
            <span style={{ color: '#d84a75' }}>●</span> CycleWell
          </Link>
          <nav className="nav-links">
            <Link to="/dashboard" className="nav-link">Dashboard</Link>
            <Link to="/cycles" className="nav-link active">Cycles</Link>
            <Link to="/daily-log" className="nav-link">Daily Log</Link>
            <Link to="/conditions" className="nav-link">Health</Link>
          </nav>
        </header>

        {/* Global / Context Error */}
        {contextError && <div className="alert-box alert-error">{contextError}</div>}
        {formError && <div className="alert-box alert-error">{formError}</div>}
        {formSuccess && <div className="alert-box alert-success">{formSuccess}</div>}

        {/* Active Cycle Overview */}
        <section className="content-card active-banner" aria-labelledby="active-cycle-title">
          <div className="card-header-flex">
            <h2 id="active-cycle-title" className="section-title">Current Active Cycle</h2>
            {activeCycle ? (
              <span className="active-badge">Ongoing</span>
            ) : (
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>No ongoing cycle</span>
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
            <p style={{ color: '#6b7280', fontSize: '0.95rem' }}>
              You do not have an ongoing cycle. Log the start of your period below to begin tracking.
            </p>
          )}
        </section>

        {/* Create / Edit Form */}
        <section className="content-card" aria-labelledby="form-title">
          <h2 id="form-title" className="section-title" style={{ marginBottom: '1.25rem' }}>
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

            <div className="form-group" style={{ margin: '0.75rem 0' }}>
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

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem' }}>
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
          <h2 id="history-title" className="section-title" style={{ marginBottom: '1.25rem' }}>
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
                    {item.isOngoing && <span className="active-badge" style={{ marginLeft: '0.5rem' }}>Active</span>}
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
  );
}
