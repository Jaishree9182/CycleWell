import React, { useState } from 'react';
import SeedCyclingShowcase from './SeedCyclingShowcase';
import { resolveSeedRecommendation } from '../utils/seedRecommendations';

const FOCUS_AREA_ITEMS = [
  { key: 'nutrition', label: 'Nutrition' },
  { key: 'movement', label: 'Movement' },
  { key: 'sleepRecovery', label: 'Sleep & Recovery' },
  { key: 'stress', label: 'Stress & Emotional Wellness' },
];

export default function LifestyleGuidance({
  guidance,
  loading = false,
  error = null,
  onRetry,
  activeCycle = undefined,
  cyclesLoading = false,
  user = null,
}) {
  const [symptomsExpanded, setSymptomsExpanded] = useState(true);

  const phaseLabel = guidance?.phase?.label || 'General Wellness Guidance';
  const isEstimated = Boolean(guidance?.phase?.isEstimated);
  const confidenceNote = guidance?.phase?.confidenceNote;
  const focusAreas = guidance?.focusAreas || {};
  const symptomSuggestions = Array.isArray(guidance?.symptomSuggestions)
    ? guidance.symptomSuggestions
    : [];
  const foodRecommendations = guidance?.foodRecommendations || null;
  const foodList = Array.isArray(foodRecommendations?.foods)
    ? foodRecommendations.foods
    : [];
  const disclaimer = guidance?.disclaimer;

  const seedRecommendation = resolveSeedRecommendation({
    guidance,
    activeCycle,
    cyclesLoading,
    user,
  });

  if (loading) {
    return (
      <section className="dashboard-card" aria-labelledby="lifestyle-guidance-title">
        <div className="dashboard-card-header">
          <h2 id="lifestyle-guidance-title" className="dashboard-section-title">
            Personalized Lifestyle Guidance
          </h2>
        </div>
        <p className="dashboard-loading">Loading your personalized lifestyle guidance...</p>
      </section>
    );
  }

  if (error) {
    return (
      <div className="guidance-sections-stack">
        <section className="dashboard-card" aria-labelledby="lifestyle-guidance-title">
          <div className="dashboard-card-header">
            <h2 id="lifestyle-guidance-title" className="dashboard-section-title">
              Personalized Lifestyle Guidance
            </h2>
          </div>
          <div className="dashboard-error guidance-error-box" role="alert">
            <span>{error}</span>
            {typeof onRetry === 'function' && (
              <button
                type="button"
                className="guidance-retry-btn"
                onClick={onRetry}
              >
                Try again
              </button>
            )}
          </div>
        </section>

        <SeedCyclingShowcase seedRecommendation={seedRecommendation} collapsible />
      </div>
    );
  }

  if (!guidance) {
    return (
      <div className="guidance-sections-stack">
        <section className="dashboard-card" aria-labelledby="lifestyle-guidance-title">
          <div className="dashboard-card-header">
            <h2 id="lifestyle-guidance-title" className="dashboard-section-title">
              Personalized Lifestyle Guidance
            </h2>
          </div>
          <div className="dashboard-empty-state">
            <p className="dashboard-empty-title">Guidance is not available yet</p>
            <p className="dashboard-empty-text">
              Start tracking your cycle or daily logs to receive tailored wellness suggestions.
            </p>
          </div>
        </section>

        <SeedCyclingShowcase seedRecommendation={seedRecommendation} collapsible />
      </div>
    );
  }

  return (
    <div className="guidance-sections-stack">
      {/* 1. Seed Cycling Showcase (Shared layout with Dashboard) */}
      <SeedCyclingShowcase seedRecommendation={seedRecommendation} collapsible />

      {/* 2. Personalized Lifestyle Guidance */}
      <section className="dashboard-card" aria-labelledby="lifestyle-guidance-title">
        <div className="dashboard-card-header">
          <h2 id="lifestyle-guidance-title" className="dashboard-section-title">
            Personalized Lifestyle Guidance
          </h2>
          <span
            className={`dashboard-status-pill ${
              isEstimated ? 'guidance-estimated' : 'guidance-general'
            }`}
          >
            {phaseLabel}
          </span>
        </div>

        <div className="guidance-content">
          {confidenceNote && (
            <p className="guidance-confidence-note">{confidenceNote}</p>
          )}

          <div className="guidance-focus-grid">
            {FOCUS_AREA_ITEMS.map(({ key, label }) => (
              <div key={key} className="guidance-focus-card">
                <h3 className="guidance-focus-title">{label}</h3>
                <p className="guidance-focus-text">
                  {focusAreas[key] || 'Listen to your body and pace your day comfortably.'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Food & Nutrition Recommendations */}
      {foodRecommendations && (
        <section className="dashboard-card" aria-labelledby="food-nutrition-title">
          <div className="dashboard-card-header">
            <h2 id="food-nutrition-title" className="dashboard-section-title">
              Food &amp; Nutrition Recommendations
            </h2>
            {foodRecommendations.title && (
              <span className="dashboard-status-pill guidance-general">
                {foodRecommendations.title}
              </span>
            )}
          </div>

          <div className="guidance-content">
            {foodList.length > 0 && (
              <ul className="guidance-food-list" aria-label="Recommended foods">
                {foodList.map((food) => (
                  <li key={food} className="guidance-food-chip">
                    {food}
                  </li>
                ))}
              </ul>
            )}

            <div className="guidance-nutrition-grid">
              {foodRecommendations.nutritionalBenefits && (
                <div className="guidance-focus-card">
                  <h3 className="guidance-focus-title">Nutritional Benefits</h3>
                  <p className="guidance-focus-text">
                    {foodRecommendations.nutritionalBenefits}
                  </p>
                </div>
              )}

              {foodRecommendations.hydrationTip && (
                <div className="guidance-focus-card">
                  <h3 className="guidance-focus-title">Hydration Guidance</h3>
                  <p className="guidance-focus-text">
                    {foodRecommendations.hydrationTip}
                  </p>
                </div>
              )}

              {foodRecommendations.mealIdea && (
                <div className="guidance-focus-card">
                  <h3 className="guidance-focus-title">Simple Meal Idea</h3>
                  <p className="guidance-focus-text">
                    {foodRecommendations.mealIdea}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. Symptom-Aware Suggestions */}
      {symptomSuggestions.length > 0 && (
        <section className="dashboard-card" aria-labelledby="symptom-suggestions-title">
          <div className="dashboard-card-header">
            <h2 id="symptom-suggestions-title" className="dashboard-section-title">
              Symptom-Aware Suggestions
            </h2>
            <button
              type="button"
              className="guidance-toggle-btn"
              aria-expanded={symptomsExpanded}
              onClick={() => setSymptomsExpanded((prev) => !prev)}
            >
              {symptomsExpanded ? 'Collapse' : 'Expand'}
            </button>
          </div>

          {symptomsExpanded && (
            <div className="guidance-symptoms-grid">
              {symptomSuggestions.map((item) => (
                <div key={item.symptom} className="guidance-symptom-card">
                  <h3 className="guidance-symptom-title">{item.title}</h3>
                  <p className="guidance-focus-text">{item.suggestion}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Medical Disclaimer */}
      {disclaimer && (
        <section className="guidance-disclaimer-card" aria-label="Medical disclaimer">
          <p className="guidance-disclaimer">{disclaimer}</p>
        </section>
      )}
    </div>
  );
}
