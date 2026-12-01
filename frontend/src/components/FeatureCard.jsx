import React from 'react';

/**
 * Reusable compact feature / highlight card with pastel accent variant.
 */
export default function FeatureCard({
  icon,
  title,
  description,
  tone = 'ivory',
}) {
  return (
    <article className={`cw-feature-card cw-feature-card-${tone}`}>
      {icon && (
        <div className="cw-feature-icon" aria-hidden="true">
          {icon}
        </div>
      )}
      <h3 className="cw-feature-title">{title}</h3>
      <p className="cw-feature-desc">{description}</p>
    </article>
  );
}
