import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getConditionPreferences, updateConditionPreferences } from '../services/api';
import '../styles/ConditionMode.css';

const AVAILABLE_CONDITIONS = [
  {
    id: 'PCOS',
    name: 'PCOS',
    description: 'Polycystic ovary syndrome symptoms such as irregular cycles, hormonal shifts, or metabolic patterns.',
  },
  {
    id: 'IRREGULAR_CYCLES',
    name: 'Irregular cycles',
    description: 'Cycles with unpredictable cycle lengths, varying intervals, or fluctuating period timing.',
  },
  {
    id: 'SEVERE_PMS',
    name: 'Severe PMS',
    description: 'Intense physical or emotional changes occurring in the days leading up to your period.',
  },
];

export default function ConditionMode() {
  const { user, token, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [selectedConditions, setSelectedConditions] = useState([]);
  const [preferenceStatus, setPreferenceStatus] = useState('NOT_SET');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Load saved preferences on mount
  useEffect(() => {
    let isMounted = true;

    async function fetchPreferences() {
      setLoading(true);
      setErrorMessage('');
      try {
        const res = await getConditionPreferences(token);
        if (isMounted && res?.data?.healthPreferences) {
          const { conditions, preferenceStatus: status } = res.data.healthPreferences;
          setSelectedConditions(Array.isArray(conditions) ? conditions : []);
          setPreferenceStatus(status || 'NOT_SET');
        }
      } catch (err) {
        if (isMounted) {
          // If fetch fails, fallback to user object in auth context if available
          if (user?.healthPreferences) {
            setSelectedConditions(user.healthPreferences.conditions || []);
            setPreferenceStatus(user.healthPreferences.preferenceStatus || 'NOT_SET');
          } else {
            setErrorMessage(err.message || 'Unable to load health preferences.');
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchPreferences();

    return () => {
      isMounted = false;
    };
  }, [token, user]);

  // Toggle specific condition
  const handleToggleCondition = (conditionId) => {
    setSuccessMessage('');
    setErrorMessage('');

    setSelectedConditions((prev) => {
      const exists = prev.includes(conditionId);
      const next = exists ? prev.filter((id) => id !== conditionId) : [...prev, conditionId];

      if (next.length > 0) {
        setPreferenceStatus('SELECTED');
      } else {
        setPreferenceStatus('NOT_SET');
      }
      return next;
    });
  };

  // Select "None of these"
  const handleSelectNone = () => {
    setSuccessMessage('');
    setErrorMessage('');

    if (preferenceStatus === 'NONE') {
      // Deselect and return to NOT_SET
      setPreferenceStatus('NOT_SET');
      setSelectedConditions([]);
    } else {
      setPreferenceStatus('NONE');
      setSelectedConditions([]);
    }
  };

  // Select "Prefer not to say"
  const handleSelectPreferNotToSay = () => {
    setSuccessMessage('');
    setErrorMessage('');

    if (preferenceStatus === 'PREFER_NOT_TO_SAY') {
      // Deselect and return to NOT_SET
      setPreferenceStatus('NOT_SET');
      setSelectedConditions([]);
    } else {
      setPreferenceStatus('PREFER_NOT_TO_SAY');
      setSelectedConditions([]);
    }
  };

  // Save preferences
  const handleSave = async (e) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');
    setSaving(true);

    try {
      let finalStatus = preferenceStatus;
      if (finalStatus === 'SELECTED' && selectedConditions.length === 0) {
        finalStatus = 'NOT_SET';
      } else if (finalStatus === 'NOT_SET' && selectedConditions.length > 0) {
        finalStatus = 'SELECTED';
      }

      const payload = {
        conditions: finalStatus === 'SELECTED' ? selectedConditions : [],
        preferenceStatus: finalStatus,
      };

      const res = await updateConditionPreferences(payload, token);

      if (res?.data?.healthPreferences) {
        setSuccessMessage('Health preferences saved successfully.');
        setSelectedConditions(res.data.healthPreferences.conditions || []);
        setPreferenceStatus(res.data.healthPreferences.preferenceStatus || 'NOT_SET');
        // Refresh authenticated user state across the app
        if (refreshUser) {
          await refreshUser();
        }
      }
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save health preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="condition-page">
      <div className="condition-container">
        {/* Navigation Bar */}
        <header className="dashboard-nav">
          <Link to="/dashboard" className="dashboard-brand">
            <span className="dashboard-brand-dot" aria-hidden="true" />
            <span>CycleWell</span>
          </Link>

          <nav className="dashboard-nav-links" aria-label="Main navigation">
            <Link to="/dashboard" className="dashboard-nav-link">
              Dashboard
            </Link>
            <Link to="/cycles" className="dashboard-nav-link">
              Cycles
            </Link>
            <Link to="/daily-log" className="dashboard-nav-link">
              Daily Log
            </Link>
            <Link to="/conditions" className="dashboard-nav-link active">
              Health Preferences
            </Link>
            <button type="button" className="dashboard-signout-btn" onClick={logout}>
              Sign Out
            </button>
          </nav>
        </header>

        {/* Intro Card */}
        <section className="condition-intro-card" aria-labelledby="condition-title">
          <span className="condition-eyebrow">Personalized Wellness</span>
          <h1 id="condition-title" className="condition-title">
            Your Health Preferences
          </h1>
          <p className="condition-disclaimer">
            Let us know if you experience patterns commonly associated with hormonal shifts.
            These selections are completely voluntary, self-reported, and can be updated or removed at any time.
          </p>

          <div className="condition-notice-banner" role="note">
            <strong>Important note:</strong> CycleWell tracks your self-reported experiences and cycle patterns.
            These preferences do not constitute a medical diagnosis and CycleWell does not diagnose hormonal conditions.
            Always consult a qualified healthcare provider for clinical evaluation.
          </div>
        </section>

        {/* Status Alerts */}
        {errorMessage && (
          <div className="condition-alert condition-alert-error" role="alert">
            <span>⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="condition-alert condition-alert-success" role="status">
            <span>✓</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* Selection Form */}
        <section className="condition-options-card" aria-labelledby="options-title">
          <h2 id="options-title" className="condition-section-title">
            Self-Reported Experiences
          </h2>
          <p className="condition-section-subtitle">
            Select any conditions that align with your experience, or choose an alternate option below.
          </p>

          {loading ? (
            <p style={{ color: '#7b6a73', padding: '1rem 0' }}>Loading your preferences...</p>
          ) : (
            <form onSubmit={handleSave}>
              <div className="condition-grid">
                {AVAILABLE_CONDITIONS.map((cond) => {
                  const isChecked = selectedConditions.includes(cond.id);
                  return (
                    <div
                      key={cond.id}
                      role="checkbox"
                      aria-checked={isChecked}
                      tabIndex={0}
                      className={`condition-card ${isChecked ? 'selected' : ''}`}
                      onClick={() => handleToggleCondition(cond.id)}
                      onKeyDown={(e) => {
                        if (e.key === ' ' || e.key === 'Enter') {
                          e.preventDefault();
                          handleToggleCondition(cond.id);
                        }
                      }}
                    >
                      <div className="condition-card-header">
                        <span className="condition-card-name">{cond.name}</span>
                        <div className="condition-checkbox">
                          {isChecked && '✓'}
                        </div>
                      </div>
                      <p className="condition-card-desc">{cond.description}</p>
                    </div>
                  );
                })}
              </div>

              {/* Exclusive Options */}
              <div className="condition-exclusive-section">
                <p className="condition-section-subtitle" style={{ marginBottom: '0.75rem' }}>
                  Or choose one of the options below (mutually exclusive with the selections above):
                </p>

                <div className="condition-exclusive-row">
                  <button
                    type="button"
                    className={`exclusive-pill-btn ${preferenceStatus === 'NONE' ? 'selected' : ''}`}
                    onClick={handleSelectNone}
                    aria-pressed={preferenceStatus === 'NONE'}
                  >
                    <span className="exclusive-pill-radio" aria-hidden="true" />
                    None of these
                  </button>

                  <button
                    type="button"
                    className={`exclusive-pill-btn ${preferenceStatus === 'PREFER_NOT_TO_SAY' ? 'selected' : ''}`}
                    onClick={handleSelectPreferNotToSay}
                    aria-pressed={preferenceStatus === 'PREFER_NOT_TO_SAY'}
                  >
                    <span className="exclusive-pill-radio" aria-hidden="true" />
                    Prefer not to say
                  </button>
                </div>
              </div>

              {/* Action buttons */}
              <div className="condition-actions-bar">
                <button
                  type="button"
                  className="condition-btn-secondary"
                  onClick={() => navigate('/dashboard')}
                >
                  Skip for now
                </button>
                <button
                  type="submit"
                  className="condition-btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Preferences'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
