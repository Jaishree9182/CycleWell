import React from 'react';

/**
 * Reusable editorial section header with eyebrow, Cormorant Garamond heading, and subtitle.
 */
export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  as: HeadingTag = 'h2',
  align = 'left',
  id,
  className = '',
}) {
  return (
    <div className={`cw-section-header cw-section-header-${align} ${className}`.trim()}>
      {eyebrow && <span className="cw-eyebrow">{eyebrow}</span>}
      <HeadingTag id={id} className="cw-section-heading">
        {title}
      </HeadingTag>
      {subtitle && <p className="cw-section-subtitle">{subtitle}</p>}
    </div>
  );
}
