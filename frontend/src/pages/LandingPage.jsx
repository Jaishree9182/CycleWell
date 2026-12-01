import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import SectionHeader from '../components/SectionHeader';
import FeatureCard from '../components/FeatureCard';
import Footer from '../components/Footer';
import '../styles/LandingPage.css';

const FEATURES = [
  {
    tone: 'ivory',
    title: 'Smart Cycle Tracking',
    description:
      'Log period dates and cycle length to view your current phase, day count, and menstrual timeline at a glance.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
        <path d="M8 3V6.2M16 3V6.2M3.5 9.5H20.5" />
        <circle cx="9.5" cy="14" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    tone: 'blush',
    title: 'Daily Symptom Logging',
    description:
      'Record flow intensity, mood, energy levels, sleep quality, and physical symptoms in one calm daily check-in.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15.8 4.2L19.8 8.2L8.6 19.4H4.6V15.4L15.8 4.2Z" />
        <path d="M13.2 6.8L17.2 10.8" />
      </svg>
    ),
  },
  {
    tone: 'sage',
    title: 'Body Literacy Score',
    description:
      'Build steady awareness of your personal rhythm through consistent tracking and clear visual feedback.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12L15 14" />
      </svg>
    ),
  },
  {
    tone: 'blush',
    title: 'Personalized Wellness Guidance',
    description:
      'Explore phase-aware nutrition, seed cycling notes, gentle movement, and self-care ideas tailored to your preferences.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19.5 4.5C13.2 4.5 8 7.8 6.4 13.6C5.8 15.6 6.1 17.7 7 19.2C8.5 20.1 10.6 20.4 12.6 19.8C18.4 18.2 19.5 11.4 19.5 4.5Z" />
        <path d="M6.4 19.5C9.4 16 12.8 12.6 16.8 9.2" />
      </svg>
    ),
  },
  {
    tone: 'ivory',
    title: 'Health Education',
    description:
      'Read approachable, evidence-informed guides on menstrual phases, symptom patterns, and when to speak with a doctor.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 5.5H10C11.1 5.5 12 6.4 12 7.5V19C12 18 11.1 17.2 10 17.2H4V5.5Z" />
        <path d="M20 5.5H14C12.9 5.5 12 6.4 12 7.5V19C12 18 12.9 17.2 14 17.2H20V5.5Z" />
      </svg>
    ),
  },
  {
    tone: 'sage',
    title: 'Doctor Reports',
    description:
      'Generate clean, printable summaries of your logged cycles and recurring symptoms before healthcare visits.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 3.5H14.5L18.5 7.5V20C18.5 20.6 18 21 17.5 21H7C6.4 21 6 20.6 6 20V4.5C6 3.9 6.4 3.5 7 3.5Z" />
        <path d="M14 3.5V8H18.5M9.5 12.5H15M9.5 16H13.5" />
      </svg>
    ),
  },
];

const PHILOSOPHY_IMAGE = {
  src: null,
  alt: 'CycleWell mindful hormonal wellness journal',
};

const STEPS = [
  {
    number: '01',
    title: 'Set your rhythm',
    description:
      'Create an account and optionally select health preferences such as PCOS or endometriosis tracking.',
  },
  {
    number: '02',
    title: 'Log a gentle minute daily',
    description:
      'Record your cycle start dates, flow, mood, energy, and symptoms whenever it feels helpful.',
  },
  {
    number: '03',
    title: 'Understand your patterns',
    description:
      'Follow your cycle overview, review phase guidance, and print structured notes for clinician visits.',
  },
];

export default function LandingPage() {
  return (
    <div className="cw-landing-page">
      <Navbar />

      <main className="cw-landing-main">
        {/* Hero Section */}
        <section className="cw-landing-hero" aria-labelledby="landing-hero-title">
          <div className="cw-hero-botanical cw-hero-botanical-left" aria-hidden="true">
            <svg viewBox="0 0 240 280" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M40 240C65 185 95 140 155 85" stroke="#D9A6A8" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
              <ellipse cx="105" cy="145" rx="22" ry="44" transform="rotate(-36 105 145)" fill="#F8DCD5" fillOpacity="0.45" />
              <ellipse cx="145" cy="108" rx="18" ry="38" transform="rotate(24 145 108)" fill="#E5EDE3" fillOpacity="0.55" />
              <circle cx="164" cy="78" r="24" fill="#FFF1EF" stroke="#D9A6A8" strokeOpacity="0.45" />
              <circle cx="164" cy="78" r="7" fill="#EFA99D" fillOpacity="0.55" />
            </svg>
          </div>

          <div className="cw-hero-botanical cw-hero-botanical-right" aria-hidden="true">
            <svg viewBox="0 0 240 280" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M200 245C172 190 142 146 84 92" stroke="#85A187" strokeWidth="1.4" strokeLinecap="round" opacity="0.48" />
              <ellipse cx="136" cy="154" rx="20" ry="42" transform="rotate(34 136 154)" fill="#E5EDE3" fillOpacity="0.55" />
              <ellipse cx="98" cy="116" rx="18" ry="36" transform="rotate(-28 98 116)" fill="#F8DCD5" fillOpacity="0.45" />
              <circle cx="78" cy="84" r="22" fill="#FFF1EF" stroke="#D9A6A8" strokeOpacity="0.45" />
              <circle cx="78" cy="84" r="6.5" fill="#EFA99D" fillOpacity="0.55" />
            </svg>
          </div>

          <div className="cw-landing-hero-inner">
            <span className="cw-hero-pill">
              <span className="cw-hero-pill-dot" aria-hidden="true" />
              Personal Hormonal Wellness
            </span>

            <h1 id="landing-hero-title" className="cw-landing-hero-title">
              Understand Your Cycle.{' '}
              <span className="cw-landing-hero-accent">Embrace Your Wellbeing.</span>
            </h1>

            <p className="cw-landing-hero-subtitle">
              A calm, thoughtful space to track cycle phases, daily symptoms, and lifestyle
              patterns — built to help you feel more connected to your body every day.
            </p>

            <div className="cw-landing-hero-actions">
              <Link to="/register" className="cw-btn-coral cw-btn-lg">
                Get Started
              </Link>
              <a href="#features" className="cw-btn-outline cw-btn-lg">
                Learn More
              </a>
            </div>

            <ul className="cw-hero-reassurance" aria-label="Platform principles">
              <li>Calm daily check-ins</li>
              <li aria-hidden="true" className="cw-hero-sep">·</li>
              <li>Inclusive condition preferences</li>
              <li aria-hidden="true" className="cw-hero-sep">·</li>
              <li>Clinician-ready summaries</li>
            </ul>
          </div>
        </section>

        {/* Feature Highlights Section */}
        <section id="features" className="cw-landing-section" aria-labelledby="features-heading">
          <div className="cw-landing-container">
            <SectionHeader
              id="features-heading"
              align="center"
              eyebrow="Core Tools"
              title="Gentle support for every phase"
              subtitle="Simple, focused tools designed around real menstrual health awareness rather than noisy charts."
            />

            <div className="cw-landing-features-grid">
              {FEATURES.map((feature) => (
                <FeatureCard
                  key={feature.title}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                  tone={feature.tone}
                />
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="cw-landing-section cw-landing-steps-band" aria-labelledby="how-it-works-heading">
          <div className="cw-landing-container">
            <SectionHeader
              id="how-it-works-heading"
              align="center"
              eyebrow="How It Works"
              title="Calm structure, at your own pace"
              subtitle="Start with what matters today and build clarity over time."
            />

            <div className="cw-landing-steps-grid">
              {STEPS.map((step) => (
                <article key={step.number} className="cw-step-card">
                  <div className="cw-step-top">
                    <span className="cw-step-number">Step {step.number}</span>
                    <span className="cw-step-line" aria-hidden="true" />
                  </div>
                  <h3 className="cw-step-title">{step.title}</h3>
                  <p className="cw-step-desc">{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Wellness Philosophy Section */}
        <section id="about" className="cw-landing-section" aria-labelledby="about-heading">
          <div className="cw-landing-container">
            <div className="cw-philosophy-grid">
              <article className="cw-philosophy-card cw-philosophy-card-main">
                <span className="cw-eyebrow">Our Philosophy</span>
                <h2 id="about-heading" className="cw-philosophy-title">
                  Designed for quiet clarity, not overwhelm
                </h2>
                <p className="cw-philosophy-copy">
                  CycleWell is built around body literacy — the belief that observing your own
                  patterns with kindness helps you advocate for your comfort and health. Whether
                  your cycle is predictable or irregular, every log contributes to clearer self-knowledge.
                </p>
                <div className="cw-philosophy-actions">
                  <Link to="/register" className="cw-btn-coral">
                    Create Free Account
                  </Link>
                  <Link to="/login" className="cw-btn-outline">
                    Sign In
                  </Link>
                </div>
              </article>

              <aside className="cw-philosophy-card cw-philosophy-card-side">
                <div className="cw-philosophy-media-frame">
                  {PHILOSOPHY_IMAGE.src ? (
                    <img
                      src={PHILOSOPHY_IMAGE.src}
                      alt={PHILOSOPHY_IMAGE.alt}
                      className="cw-philosophy-media-photo"
                    />
                  ) : (
                    <div
                      className="cw-philosophy-media-placeholder"
                      role="img"
                      aria-label="Wellness philosophy photograph placeholder"
                    >
                      <span className="cw-philosophy-media-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="5" width="18" height="14" rx="2.5" />
                          <circle cx="8.5" cy="10" r="1.4" />
                          <path d="M21 15.5L16.2 11L11 16L8.2 13.5L3 18" />
                        </svg>
                      </span>
                      <span className="cw-philosophy-media-label">
                        Editorial photograph coming soon
                      </span>
                    </div>
                  )}
                </div>

                <h3 className="cw-philosophy-side-title">What guides CycleWell</h3>
                <ul className="cw-philosophy-list">
                  <li>
                    <strong>Inclusive tracking modes</strong>
                    <span>Optional PCOS and endometriosis preferences adapt your reminders and guidance.</span>
                  </li>
                  <li>
                    <strong>Evidence-informed education</strong>
                    <span>Clear cycle literacy guides separated from myths and sensational advice.</span>
                  </li>
                  <li>
                    <strong>Clinician-ready summaries</strong>
                    <span>Organize your cycle history and symptoms cleanly before medical visits.</span>
                  </li>
                </ul>
              </aside>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
