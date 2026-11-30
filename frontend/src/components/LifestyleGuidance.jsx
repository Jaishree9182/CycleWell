import React from 'react';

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
}) {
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
  const seedCycling = guidance?.seedCyclingGuidance || null;
  const seedList = Array.isArray(seedCycling?.seeds) ? seedCycling.seeds : [];
  const disclaimer = guidance?.disclaimer;

  return (
    <section className="dashboard-card" aria-labelledby="lifestyle-guidance-title">
      <div className="dashboard-card-header">
        <h2 id="lifestyle-guidance-title" className="dashboard-section-title">
          Personalized Lifestyle Guidance
        </h2>

        {!loading && !error && guidance && (
          <span
            className={`dashboard-status-pill ${
              isEstimated ? 'guidance-estimated' : 'guidance-general'
            }`}
          >
            {phaseLabel}
          </span>
        )}
      </div>

      {loading && (
        <p className="dashboard-loading">Loading your personalized lifestyle guidance...</p>
      )}

      {!loading && error && (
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
      )}

      {!loading && !error && !guidance && (
        <div className="dashboard-empty-state">
          <p className="dashboard-empty-title">Guidance is not available yet</p>
          <p className="dashboard-empty-text">
            Start tracking your cycle or daily logs to receive tailored wellness suggestions.
          </p>
        </div>
      )}

      {!loading && !error && guidance && (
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

          {foodRecommendations && (
            <div className="guidance-food-section">
              <h3 className="guidance-subheading">Food &amp; Nutrition Recommendations</h3>
              {foodRecommendations.title && (
                <p className="guidance-food-title">{foodRecommendations.title}</p>
              )}

              {foodList.length > 0 && (
                <ul className="guidance-food-list" aria-label="Recommended foods">
                  {foodList.map((food) => (
                    <li key={food} className="guidance-food-chip">
                      {food}
                    </li>
                  ))}
                </ul>
              )}

              {foodRecommendations.nutritionalBenefits && (
                <p className="guidance-food-detail">
                  <strong>Nutritional benefits:</strong> {foodRecommendations.nutritionalBenefits}
                </p>
              )}

              {foodRecommendations.hydrationTip && (
                <p className="guidance-food-detail">
                  <strong>Hydration tip:</strong> {foodRecommendations.hydrationTip}
                </p>
              )}

              {foodRecommendations.mealIdea && (
                <p className="guidance-food-detail">
                  <strong>Simple meal idea:</strong> {foodRecommendations.mealIdea}
                </p>
              )}
            </div>
          )}

          {seedCycling && (
            <div className="guidance-seed-section">
              <div className="guidance-seed-header">
                <h3 className="guidance-subheading">
                  {seedCycling.title || 'Seed Cycling Education'}
                </h3>
                {seedCycling.phaseAssociation && (
                  <span className="guidance-seed-badge">
                    {seedCycling.phaseAssociation}
                  </span>
                )}
              </div>

              {seedCycling.traditionalContext && (
                <p className="guidance-food-detail">{seedCycling.traditionalContext}</p>
              )}

              {seedList.length > 0 && (
                <div className="guidance-seed-grid">
                  {seedList.map((seed) => (
                    <div key={seed.name} className="guidance-seed-card">
                      <h4 className="guidance-seed-name">{seed.name}</h4>
                      {seed.foodUses && (
                        <p className="guidance-food-detail">
                          <strong>Food uses:</strong> {seed.foodUses}
                        </p>
                      )}
                      {seed.nutritionalInfo && (
                        <p className="guidance-food-detail">
                          <strong>Nutrition:</strong> {seed.nutritionalInfo}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {seedCycling.evidenceAndSafetyNote && (
                <p className="guidance-seed-safety">{seedCycling.evidenceAndSafetyNote}</p>
              )}
            </div>
          )}

          {symptomSuggestions.length > 0 && (
            <div className="guidance-symptoms-section">
              <h3 className="guidance-subheading">Symptom-Aware Suggestions</h3>
              <ul className="guidance-symptom-list">
                {symptomSuggestions.map((item) => (
                  <li key={item.symptom} className="guidance-symptom-item">
                    <strong className="guidance-symptom-title">{item.title}:</strong>{' '}
                    <span>{item.suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {disclaimer && (
            <p className="guidance-disclaimer">{disclaimer}</p>
          )}
        </div>
      )}
    </section>
  );
}
