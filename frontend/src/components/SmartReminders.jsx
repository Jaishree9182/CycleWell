import React, { useCallback, useEffect, useState } from 'react';
import {
  getReminders,
  updateReminderPreferences,
  dismissReminder,
} from '../services/api';

export default function SmartReminders({ token }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const loadReminders = useCallback(async () => {
    if (!token) {
      setData(null);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await getReminders(token);
      setData(res?.data || null);
    } catch (err) {
      setError(err.message || 'Unable to load reminders.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const handleUpdatePreference = async (updates) => {
    if (!data?.preferences || saving) return;

    setSaving(true);
    setError(null);
    try {
      await updateReminderPreferences(updates, token);
      await loadReminders();
    } catch (err) {
      setError(err.message || 'Unable to update reminder preferences.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePreference = (field) => {
    if (!data?.preferences) return;
    handleUpdatePreference({ [field]: !data.preferences[field] });
  };

  const handleDismiss = async (reminderId) => {
    if (!reminderId || saving) return;
    setSaving(true);
    setError(null);
    try {
      await dismissReminder(reminderId, token);
      setData((prev) =>
        prev
          ? {
              ...prev,
              reminders: prev.reminders.filter((r) => r._id !== reminderId),
            }
          : prev
      );
    } catch (err) {
      setError(err.message || 'Unable to dismiss reminder.');
    } finally {
      setSaving(false);
    }
  };

  const preferences = data?.preferences || {
    periodReminderEnabled: true,
    periodReminderDaysBefore: 2,
    dailyLogReminderEnabled: true,
    dailyLogReminderTime: '20:00',
  };
  const periodEstimate = data?.periodEstimate || null;
  const reminders = Array.isArray(data?.reminders) ? data.reminders : [];

  return (
    <section className="dashboard-card" aria-labelledby="smart-reminders-title">
      <div className="dashboard-card-header">
        <h2 id="smart-reminders-title" className="dashboard-section-title">
          Smart Reminders &amp; Alerts
        </h2>
        <span className="dashboard-status-pill guidance-general">
          In-App Only
        </span>
      </div>

      {loading && (
        <p className="dashboard-loading">Loading your reminders...</p>
      )}

      {!loading && error && (
        <div className="dashboard-error guidance-error-box" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="guidance-retry-btn"
            onClick={loadReminders}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && data && (
        <div className="reminders-content">
          <div className="reminders-preferences">
            <label className="reminders-toggle-label">
              <input
                type="checkbox"
                checked={Boolean(preferences.periodReminderEnabled)}
                onChange={() => handleTogglePreference('periodReminderEnabled')}
                disabled={saving}
              />
              <span>Upcoming period estimate reminders</span>
            </label>

            <label className="reminders-toggle-label">
              <input
                type="checkbox"
                checked={Boolean(preferences.dailyLogReminderEnabled)}
                onChange={() => handleTogglePreference('dailyLogReminderEnabled')}
                disabled={saving}
              />
              <span>Daily logging check-in prompts</span>
            </label>

            <div className="reminders-control-group">
              <label htmlFor="period-days-before" className="reminders-control-label">
                Notify days before estimate
              </label>
              <select
                id="period-days-before"
                className="reminders-control-input"
                value={preferences.periodReminderDaysBefore ?? 2}
                onChange={(e) =>
                  handleUpdatePreference({
                    periodReminderDaysBefore: Number(e.target.value),
                  })
                }
                disabled={saving || !preferences.periodReminderEnabled}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                  <option key={day} value={day}>
                    {day} {day === 1 ? 'day' : 'days'}
                  </option>
                ))}
              </select>
            </div>

            <div className="reminders-control-group">
              <label htmlFor="daily-log-time" className="reminders-control-label">
                Preferred reminder time
              </label>
              <input
                id="daily-log-time"
                type="time"
                className="reminders-control-input"
                value={preferences.dailyLogReminderTime || '20:00'}
                onChange={(e) =>
                  handleUpdatePreference({ dailyLogReminderTime: e.target.value })
                }
                disabled={saving || !preferences.dailyLogReminderEnabled}
              />
            </div>
          </div>

          <p className="reminders-inapp-note">
            Reminders are displayed in-app when you visit your dashboard and are not sent as background or push notifications.
            {saving ? ' Saving preferences...' : ''}
          </p>

          {periodEstimate && (
            <div className="reminders-estimate-box">
              <p className="reminders-estimate-text">
                <strong>Period Estimate:</strong> {periodEstimate.note}
              </p>
              {periodEstimate.disclaimer && (
                <p className="reminders-estimate-disclaimer">
                  {periodEstimate.disclaimer}
                </p>
              )}
            </div>
          )}

          {reminders.length === 0 ? (
            <div className="dashboard-empty-state">
              <p className="dashboard-empty-title">You&apos;re all caught up</p>
              <p className="dashboard-empty-text">
                No active reminders right now. Adjust your preferences above anytime.
              </p>
            </div>
          ) : (
            <ul className="reminders-list">
              {reminders.map((item) => (
                <li key={item._id || item.dedupeKey} className="reminders-item">
                  <div className="reminders-item-body">
                    <span className="reminders-item-title">{item.title}</span>
                    <p className="reminders-item-message">{item.message}</p>
                  </div>
                  {item._id && (
                    <button
                      type="button"
                      className="reminders-dismiss-btn"
                      onClick={() => handleDismiss(item._id)}
                      disabled={saving}
                    >
                      Dismiss
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
