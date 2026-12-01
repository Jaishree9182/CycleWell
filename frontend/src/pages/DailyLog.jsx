import React, { useState, useEffect } from 'react';
import { useDailyLogs } from '../context/DailyLogContext';
import { useScore } from '../context/ScoreContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import '../styles/Cycles.css';
import '../styles/DailyLog.css';

const FLOW_OPTIONS = ['none', 'spotting', 'light', 'medium', 'heavy'];

const SYMPTOM_OPTIONS = [
  'cramps',
  'headache',
  'bloating',
  'fatigue',
  'acne',
  'backache',
  'breast_tenderness',
  'nausea',
  'insomnia',
];

const MOOD_OPTIONS = [
  'happy',
  'calm',
  'sensitive',
  'sad',
  'irritable',
  'anxious',
  'energetic',
  'tired',
];

export default function DailyLog() {
  const {
    logs,
    loading,
    error: contextError,
    fetchLogsByRange,
    upsertDailyLog,
    updateDailyLog,
    deleteDailyLog,
  } = useDailyLogs();
  const { refreshScore } = useScore();

  // Form State
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [flow, setFlow] = useState('none');
  const [symptoms, setSymptoms] = useState([]);
  const [symptomFree, setSymptomFree] = useState(false);
  const [mood, setMood] = useState('');
  const [notes, setNotes] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Filter State (Default current month)
  const [startDateFilter, setStartDateFilter] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [endDateFilter, setEndDateFilter] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    return d.toISOString().slice(0, 10);
  });

  // Status
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Initial load
  useEffect(() => {
    if (startDateFilter && endDateFilter) {
      fetchLogsByRange({ startDate: startDateFilter, endDate: endDateFilter }).catch(() => {});
    }
  }, [fetchLogsByRange, startDateFilter, endDateFilter]);

  // Symptom toggling: selecting a symptom automatically resets symptomFree to false
  const toggleSymptom = (sym) => {
    setSymptoms((prev) => {
      const updated = prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym];
      return updated;
    });
    setSymptomFree(false);
  };

  // Symptom-free toggle: selecting symptom-free clears all symptoms
  const toggleSymptomFree = () => {
    setSymptomFree((prev) => {
      const nextVal = !prev;
      if (nextVal) {
        setSymptoms([]);
      }
      return nextVal;
    });
  };

  // Start edit setup
  const startEdit = (log) => {
    setEditingId(log._id);
    setDate(log.date ? log.date.slice(0, 10) : '');
    setFlow(log.flow || 'none');
    setSymptoms(log.symptoms || []);
    setSymptomFree(Boolean(log.symptomFree));
    setMood(log.mood || '');
    setNotes(log.notes || '');
    setFormError('');
    setFormSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDate(new Date().toISOString().slice(0, 10));
    setFlow('none');
    setSymptoms([]);
    setSymptomFree(false);
    setMood('');
    setNotes('');
    setFormError('');
  };

  // Submit log
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!date) {
      setFormError('Date is required.');
      return;
    }

    if (symptomFree && symptoms.length > 0) {
      setFormError('symptomFree cannot be true when symptoms are selected.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateDailyLog(editingId, {
          flow,
          symptoms,
          symptomFree,
          mood: mood || null,
          notes: notes.trim() || null,
        });
        setFormSuccess('Daily log updated successfully.');
        cancelEdit();
        refreshScore({ force: true }).catch(() => {});
      } else {
        await upsertDailyLog({
          date,
          flow,
          symptoms,
          symptomFree,
          mood: mood || null,
          notes: notes.trim() || null,
        });
        setFormSuccess('Daily log recorded successfully.');
        refreshScore({ force: true }).catch(() => {});
      }
    } catch (err) {
      setFormError(err.message || 'Failed to save daily log.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete log
  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this log entry?')) {
      try {
        await deleteDailyLog(id);
        setFormSuccess('Daily log entry deleted.');
        refreshScore({ force: true }).catch(() => {});
      } catch (err) {
        setFormError(err.message || 'Failed to delete daily log.');
      }
    }
  };

  // Filter apply
  const handleApplyFilter = (e) => {
    e.preventDefault();
    if (new Date(startDateFilter) > new Date(endDateFilter)) {
      setFormError('Filter start date cannot be after end date.');
      return;
    }
    fetchLogsByRange({ startDate: startDateFilter, endDate: endDateFilter }).catch((err) =>
      setFormError(err.message)
    );
  };

  return (
    <>
      <Navbar />
      <div className="app-page">
        <div className="app-container">

        <section className="daily-hero" aria-labelledby="daily-page-title">
          <div className="daily-hero-body">
            <span className="daily-eyebrow">Daily Check-In</span>
            <h1 id="daily-page-title" className="daily-hero-title">
              Daily Symptom &amp; Wellness Log
            </h1>
            <p className="daily-hero-subtitle">
              Record period flow, physical signals, mood, and everyday reflections in one calm check-in to spot personal patterns over time.
            </p>
          </div>
          <div className="daily-hero-count" aria-live="polite">
            <span className="daily-hero-count-num">{logs.length}</span>
            <span className="daily-hero-count-label">
              {logs.length === 1 ? 'Entry in range' : 'Entries in range'}
            </span>
          </div>
        </section>

        {/* Status Alerts */}
        {contextError && (
          <div className="alert-box alert-error daily-alert" role="alert">
            {contextError}
          </div>
        )}
        {formError && (
          <div className="alert-box alert-error daily-alert" role="alert">
            {formError}
          </div>
        )}
        {formSuccess && (
          <div className="alert-box alert-success daily-alert" role="status">
            {formSuccess}
          </div>
        )}

        {/* Daily Log Form */}
        <section className="content-card" aria-labelledby="daily-form-title">
          <div className="card-header-flex daily-form-header">
            <h2 id="daily-form-title" className="section-title">
              {editingId ? 'Edit Daily Check-In' : 'Record Daily Check-In'}
            </h2>
            {editingId && (
              <span className="daily-editing-pill">Editing existing entry</span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="daily-form">
            <div className="form-group">
              <label htmlFor="log-date" className="form-label">Date *</label>
              <input
                id="log-date"
                type="date"
                className="form-input daily-date-input"
                value={date}
                disabled={Boolean(editingId)}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            {/* Flow selection */}
            <div className="form-group">
              <span className="form-label">Flow Intensity</span>
              <div className="flow-selector" role="group" aria-label="Flow intensity">
                {FLOW_OPTIONS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={flow === f}
                    className={`flow-btn flow-btn-${f} ${flow === f ? 'selected' : ''}`}
                    onClick={() => setFlow(f)}
                  >
                    <span className="flow-btn-dot" aria-hidden="true" />
                    <span>{f}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Symptoms selection */}
            <div className="form-group">
              <span className="form-label">Symptoms &amp; Physical Signals</span>
              <div className="symptom-chips" role="group" aria-label="Symptoms and physical signals">
                <button
                  type="button"
                  className={`chip-btn chip-btn-symptom-free ${symptomFree ? 'selected' : ''}`}
                  onClick={toggleSymptomFree}
                  aria-pressed={symptomFree}
                >
                  <span className="symptom-free-icon" aria-hidden="true">✓</span> Symptom-free today
                </button>
                {SYMPTOM_OPTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip-btn ${symptoms.includes(s) ? 'selected' : ''}`}
                    onClick={() => toggleSymptom(s)}
                    aria-pressed={symptoms.includes(s)}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {/* Mood selection */}
            <div className="form-group">
              <div className="daily-field-head">
                <span id="log-mood-label" className="form-label">
                  Mood (Optional)
                </span>
                {mood && (
                  <button
                    type="button"
                    className="daily-clear-mood-btn"
                    onClick={() => setMood('')}
                  >
                    Clear mood
                  </button>
                )}
              </div>
              <div
                className="mood-selector-grid"
                role="group"
                aria-labelledby="log-mood-label"
              >
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mood === m}
                    className={`mood-card-btn ${mood === m ? 'selected' : ''}`}
                    onClick={() => setMood((prev) => (prev === m ? '' : m))}
                  >
                    <span className="mood-card-dot" aria-hidden="true" />
                    <span className="mood-card-label">{m}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div className="form-group">
              <label htmlFor="log-notes" className="form-label">Notes &amp; Observations (Optional)</label>
              <textarea
                id="log-notes"
                className="form-textarea daily-notes-textarea"
                rows="3"
                placeholder="Water intake, energy levels, medication, or thoughts..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="daily-form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : editingId ? 'Update Log' : 'Save Daily Log'}
              </button>
              {editingId && (
                <button type="button" className="btn-secondary" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Date Filter & Logs List */}
        <section className="content-card" aria-labelledby="history-logs-title">
          <div className="card-header-flex">
            <h2 id="history-logs-title" className="section-title">Log History</h2>
          </div>

          <form onSubmit={handleApplyFilter} className="filter-bar">
            <div className="form-group daily-filter-group">
              <label htmlFor="filter-start" className="form-label daily-filter-label">From</label>
              <input
                id="filter-start"
                type="date"
                className="form-input daily-filter-input"
                value={startDateFilter}
                onChange={(e) => setStartDateFilter(e.target.value)}
              />
            </div>
            <div className="form-group daily-filter-group">
              <label htmlFor="filter-end" className="form-label daily-filter-label">To</label>
              <input
                id="filter-end"
                type="date"
                className="form-input daily-filter-input"
                value={endDateFilter}
                onChange={(e) => setEndDateFilter(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-secondary daily-filter-btn">
              Apply Range
            </button>
          </form>

          {loading && logs.length === 0 ? (
            <div className="empty-state">Loading daily logs...</div>
          ) : logs.length === 0 ? (
            <div className="empty-state">No logs recorded for this date range. Record today&apos;s check-in above!</div>
          ) : (
            logs.map((item) => (
              <div key={item._id} className="log-item">
                <div className="log-content">
                  <div className="log-date-badge">
                    {new Date(item.date).toLocaleDateString(undefined, {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>

                  <div className="tag-list">
                    {item.flow && item.flow !== 'none' && (
                      <span className="tag tag-flow">Flow: {item.flow}</span>
                    )}
                    {item.mood && (
                      <span className="tag tag-mood">Mood: {item.mood}</span>
                    )}
                    {item.symptomFree && (
                      <span className="tag tag-symptom-free">Symptom-free</span>
                    )}
                    {item.symptoms &&
                      item.symptoms.map((s) => (
                        <span key={s} className="tag">{s.replace('_', ' ')}</span>
                      ))}
                  </div>

                  {item.notes && (
                    <p className="daily-log-notes">
                      {item.notes}
                    </p>
                  )}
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
