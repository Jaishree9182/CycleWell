import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../styles/SeedCyclingShowcase.css';

/**
 * Shared 4-card Seed Cycling showcase rendered identically on Dashboard and Wellness Guidance.
 * Renders 4:3 local seed photographs inside responsive image frames with graceful placeholder fallback.
 */
export default function SeedCyclingShowcase({
  seedRecommendation,
  loading = false,
  collapsible = false,
  showExploreLink = false,
}) {
  const [expanded, setExpanded] = useState(true);

  if (loading) {
    return (
      <section className="seed-showcase-card" aria-labelledby="seed-cycling-title">
        <div className="seed-showcase-header">
          <h2 id="seed-cycling-title" className="seed-showcase-title">
            Seed Cycling
          </h2>
        </div>
        <p className="dashboard-loading">Loading seed recommendations...</p>
      </section>
    );
  }

  if (!seedRecommendation) {
    return null;
  }

  const allSeeds = Array.isArray(seedRecommendation.allSeeds)
    ? seedRecommendation.allSeeds
    : [];

  return (
    <section className="seed-showcase-card" aria-labelledby="seed-cycling-title">
      <div className="seed-showcase-header">
        <div className="seed-showcase-title-group">
          <span className="seed-showcase-eyebrow">Optional Culinary Practice</span>
          <h2 id="seed-cycling-title" className="seed-showcase-title">
            {seedRecommendation.title || 'Seed Cycling'}
          </h2>
        </div>

        <div className="seed-showcase-header-actions">
          <span
            className={`seed-phase-pill ${
              seedRecommendation.hasPhaseMatch
                ? 'seed-phase-pill-active'
                : 'seed-phase-pill-neutral'
            }`}
          >
            {seedRecommendation.badgeLabel}
          </span>

          {showExploreLink && (
            <Link to="/wellness-guidance" className="dashboard-section-link">
              Full Guidance →
            </Link>
          )}

          {collapsible && (
            <button
              type="button"
              className="guidance-toggle-btn"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? 'Collapse' : 'Expand'}
            </button>
          )}
        </div>
      </div>

      {(!collapsible || expanded) && (
        <div className="seed-showcase-body">
          {/* Phase Banner (Recommended Pair OR Graceful Fallback) */}
          {seedRecommendation.hasPhaseMatch ? (
            <div className="seed-banner seed-banner-active">
              <div className="seed-banner-copy">
                <span className="seed-banner-eyebrow">
                  Recommended for Your Current Phase
                  {seedRecommendation.cycleDay
                    ? ` · Cycle Day ${seedRecommendation.cycleDay}`
                    : ''}
                </span>
                <h3 className="seed-banner-title">
                  {seedRecommendation.combinationTitle}
                </h3>
                <p className="seed-banner-subtitle">
                  {seedRecommendation.combinationSubtitle}
                </p>
              </div>
              <div className="seed-serving-chip">
                {seedRecommendation.dailyServingSummary}
              </div>
            </div>
          ) : (
            <div className="seed-banner seed-banner-fallback">
              <div className="seed-banner-copy">
                <h3 className="seed-banner-fallback-title">
                  {seedRecommendation.headline}
                </h3>
                <p className="seed-banner-subtitle">
                  {seedRecommendation.description}
                </p>
              </div>
              {seedRecommendation.actionLink && (
                <Link
                  to={seedRecommendation.actionLink.to}
                  className="dashboard-section-link"
                >
                  {seedRecommendation.actionLink.label} →
                </Link>
              )}
            </div>
          )}

          {/* 4-Seed Responsive Grid (2 Columns Desktop, 1 Column Mobile) */}
          <div className="seed-cards-grid" aria-label="Four seed cycling foods">
            {allSeeds.map((seed) => {
              const cardStateClass = seedRecommendation.hasPhaseMatch
                ? seed.isRecommended
                  ? 'seed-card-highlighted'
                  : 'seed-card-muted'
                : 'seed-card-neutral';

              return (
                <article
                  key={seed.id}
                  className={`seed-card ${cardStateClass}`}
                  data-seed-id={seed.id}
                  data-recommended={seed.isRecommended ? 'true' : 'false'}
                >
                  {/* 4:3 Local Seed Photograph Frame */}
                  <div className="seed-image-frame">
                    {seed.imageSrc ? (
                      <img
                        src={seed.imageSrc}
                        alt={seed.imageAlt || seed.fullName}
                        className="seed-image-photo"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <div
                        className="seed-image-placeholder"
                        role="img"
                        aria-label={`${seed.fullName} image placeholder`}
                      >
                        <span className="seed-placeholder-icon" aria-hidden="true">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <rect x="3" y="5" width="18" height="14" rx="2.5" />
                            <circle cx="8.5" cy="10" r="1.4" />
                            <path d="M21 15.5L16.2 11L11 16L8.2 13.5L3 18" />
                          </svg>
                        </span>
                        <span className="seed-placeholder-label">
                          Image coming soon
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Minimal Seed Details */}
                  <div className="seed-card-content">
                    <div className="seed-card-top-row">
                      <h4 className="seed-card-name">{seed.fullName}</h4>
                      <span
                        className={`seed-card-status ${
                          seed.isRecommended
                            ? 'seed-card-status-active'
                            : 'seed-card-status-phase'
                        }`}
                      >
                        {seed.isRecommended ? 'Recommended Now' : seed.phaseTag}
                      </span>
                    </div>

                    <p className="seed-card-portion">{seed.suggestedQuantity}</p>

                    <p className="seed-card-desc">
                      {seed.nutritionalInfo} {seed.preparationTips}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Existing Educational Health Disclaimer */}
          <p className="seed-disclaimer-box">{seedRecommendation.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
