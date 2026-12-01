import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCycles } from '../context/CycleContext';
import { useDailyLogs } from '../context/DailyLogContext';
import { getLifestyleGuidance } from '../services/api';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import LifestyleGuidance from '../components/LifestyleGuidance';
import '../styles/Dashboard.css';
import '../styles/WellnessGuidance.css';

export default function WellnessGuidance() {
  const { user, token } = useAuth();
  const { activeCycle, loading: cyclesLoading } = useCycles();
  const { logs } = useDailyLogs();

  const conditionsKey = Array.isArray(user?.healthPreferences?.conditions)
    ? user.healthPreferences.conditions.join(',')
    : '';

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

  return (
    <>
      <Navbar />
      <div className="wellness-page">
        <main className="wellness-container">
          <section className="wellness-hero" aria-labelledby="wellness-page-heading">
            <div className="wellness-hero-body">
              <span className="dashboard-eyebrow">Cycle-Aware Support</span>
              <h1 id="wellness-page-heading" className="wellness-page-title">
                Your Wellness Guidance
              </h1>
              <p className="wellness-page-subtitle">
                Personalized cycle-phase focus areas, nourishing food ideas, seed cycling education, and symptom comfort care.
              </p>
            </div>

            <div className="wellness-hero-actions">
              <Link to="/dashboard" className="dashboard-action-secondary">
                ← Back to Home
              </Link>
              <Link to="/daily-log" className="dashboard-action-primary">
                Log Today
              </Link>
            </div>
          </section>

          <LifestyleGuidance
            guidance={guidance}
            loading={guidanceLoading}
            error={guidanceError}
            onRetry={fetchGuidance}
            activeCycle={activeCycle}
            cyclesLoading={cyclesLoading}
            user={user}
          />
        </main>
      </div>
      <Footer />
    </>
  );
}
