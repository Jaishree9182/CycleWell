import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import '../styles/HealthEducation.css';

const SYMPTOMS = [
  {
    id: 'cramps',
    name: 'Menstrual cramps',
    feelsLike: 'Dull, throbbing, or cramping sensations in the lower abdomen, sometimes radiating to the lower back or thighs.',
    timing: 'Most commonly right before or during the first few days of menstrual bleeding.',
    selfCare: 'Gentle warmth on the lower abdomen, light stretching, hydration, and rest.',
    seekAdvice: 'If pain is severe, worsens over time, disrupts daily activities, or is not eased by usual comfort measures.',
  },
  {
    id: 'bloating',
    name: 'Bloating',
    feelsLike: 'A feeling of fullness, tightness, or mild swelling in the abdomen.',
    timing: 'Often noticed in the days leading up to a period (luteal phase) or early in menstruation.',
    selfCare: 'Steady water intake, smaller balanced meals, and gentle walking.',
    seekAdvice: 'If bloating is persistent across the whole month, painful, or accompanied by significant digestive changes.',
  },
  {
    id: 'headaches',
    name: 'Headaches',
    feelsLike: 'Dull pressure or throbbing head pain, sometimes accompanied by sensitivity to light or sound.',
    timing: 'Can appear around hormonal shifts just before menstruation or mid-cycle.',
    selfCare: 'Resting in a quiet, dimly lit room, staying hydrated, and taking regular screen breaks.',
    seekAdvice: 'If headaches are sudden and severe, include vision changes, or interfere with daily life.',
  },
  {
    id: 'mood',
    name: 'Mood changes',
    feelsLike: 'Shifts in emotional sensitivity, irritability, low energy, or feeling more anxious or tearful.',
    timing: 'Commonly reported in the luteal phase before a period starts.',
    selfCare: 'Consistent sleep, gentle movement, journaling, and pacing stressful commitments.',
    seekAdvice: 'If mood shifts feel overwhelming, last most of the month, or affect your relationships or safety.',
  },
  {
    id: 'breast_tenderness',
    name: 'Breast tenderness',
    feelsLike: 'Soreness, heaviness, or sensitivity in one or both breasts.',
    timing: 'Frequently occurs in the days between ovulation and the start of a period.',
    selfCare: 'Wearing a comfortable, supportive bra and choosing low-impact movement.',
    seekAdvice: 'If you notice a new lump, skin changes, nipple discharge, or pain that does not follow a cyclic pattern.',
  },
  {
    id: 'spotting',
    name: 'Spotting',
    feelsLike: 'Very light pink, red, or brown bleeding outside of your usual period flow.',
    timing: 'Can happen around mid-cycle, just before a period, or after starting/changing contraception.',
    selfCare: 'Note the date, color, and any accompanying symptoms in your daily log.',
    seekAdvice: 'If spotting is frequent, happens after intercourse, or occurs alongside pelvic pain.',
  },
  {
    id: 'fatigue',
    name: 'Fatigue',
    feelsLike: 'Unusual tiredness, heavy limbs, or lower stamina than usual.',
    timing: 'Often felt during menstruation or the late luteal phase.',
    selfCare: 'Prioritizing sleep, eating regular iron- and protein-containing meals, and opting for gentle movement.',
    seekAdvice: 'If exhaustion is persistent, paired with dizziness or shortness of breath, or does not improve with rest.',
  },
  {
    id: 'discharge',
    name: 'Changes in discharge',
    feelsLike: 'Variations in cervical fluid texture and color—from dry or sticky to creamy or clear and stretchy.',
    timing: 'Changes naturally across the cycle, often becoming clearer and stretchier around mid-cycle.',
    selfCare: 'Wear breathable cotton underwear and avoid scented soaps or douching.',
    seekAdvice: 'If discharge has a strong odor, unusual green/gray color, itching, burning, or pelvic pain.',
  },
];

const CYCLE_PHASES = [
  {
    name: 'Menstrual phase',
    hormones: 'Estrogen and progesterone are at their lowest levels as the uterine lining sheds.',
    experiences: 'Bleeding, lower abdominal cramps, lower backache, or lower energy are common, though experiences vary.',
  },
  {
    name: 'Follicular phase',
    hormones: 'Estrogen gradually rises as the ovaries prepare an egg for release.',
    experiences: 'Many people notice steadier or rising energy and lighter mood, though this varies from person to person.',
  },
  {
    name: 'Ovulation',
    hormones: 'A surge in luteinizing hormone (LH) triggers the release of an egg around mid-cycle.',
    experiences: 'Some people notice clearer, stretchy cervical discharge or mild one-sided lower abdominal twinges.',
  },
  {
    name: 'Luteal phase',
    hormones: 'Progesterone rises after ovulation and then drops if pregnancy does not occur.',
    experiences: 'Bloating, breast tenderness, fatigue, or mood shifts can occur in the days before bleeding begins.',
  },
];

const MYTH_FACT_CARDS = [
  {
    id: 'm1',
    myth: 'Every healthy menstrual cycle is exactly 28 days long.',
    fact: 'Fact: Cycle lengths vary widely. Many adults have cycles anywhere from 21 to 35 days, and individual cycles can shift from month to month.',
  },
  {
    id: 'm2',
    myth: 'Severe, debilitating period pain is just something you have to put up with.',
    fact: 'Fact: While mild cramps are common, pain that stops you from daily activities warrants a conversation with a healthcare provider.',
  },
  {
    id: 'm3',
    myth: 'Ovulation always happens on Day 14.',
    fact: 'Fact: Day 14 is only an average based on a 28-day cycle. Ovulation timing varies by cycle length and from month to month.',
  },
  {
    id: 'm4',
    myth: 'Irregular periods always mean something is seriously wrong.',
    fact: 'Fact: Stress, travel, sleep changes, and life stages can temporarily shift cycles, though persistent irregularity is worth discussing with a clinician.',
  },
  {
    id: 'm5',
    myth: 'Vaginal discharge is always a sign of an infection.',
    fact: 'Fact: Clear or creamy discharge that changes across the month is a typical part of the cycle. Only sudden changes with odor, itching, or pain need medical review.',
  },
  {
    id: 'm6',
    myth: 'You cannot get pregnant if you have sex during your period.',
    fact: 'Fact: While less likely, pregnancy can still occur depending on cycle length and ovulation timing, because sperm can survive for several days.',
  },
];

const EDUCATION_HERO_IMAGE = {
  src: null,
  alt: 'Menstrual health and cycle literacy wellness guide',
};

const QUICK_SECTIONS = [
  { href: '#symptom-library', label: 'Symptom Library' },
  { href: '#cycle-education', label: 'Cycle Phases' },
  { href: '#myth-fact', label: 'Myth vs Fact' },
  { href: '#seek-help', label: 'When to Seek Help' },
];

export default function HealthEducation() {
  const [selectedSymptomId, setSelectedSymptomId] = useState(SYMPTOMS[0].id);
  const [revealedMyths, setRevealedMyths] = useState({});

  const activeSymptom =
    SYMPTOMS.find((s) => s.id === selectedSymptomId) || SYMPTOMS[0];

  const toggleMyth = (id) => {
    setRevealedMyths((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      <Navbar />
      <div className="edu-page">
        <div className="edu-container">

        <section className="edu-hero" aria-labelledby="edu-heading">
          <div className="edu-hero-body">
            <span className="edu-eyebrow">Health Education</span>
            <h1 id="edu-heading" className="edu-heading">
              Is This Normal?
            </h1>
            <p className="edu-subtitle">
              Understand your cycle, recognize common experiences, and know when to seek support.
            </p>

            <div className="edu-hero-actions">
              <Link to="/dashboard" className="edu-back-link">
                ← Back to Dashboard
              </Link>
              <nav className="edu-section-nav" aria-label="Jump to education topic">
                {QUICK_SECTIONS.map((sec) => (
                  <a key={sec.href} href={sec.href} className="edu-section-jump">
                    {sec.label}
                  </a>
                ))}
              </nav>
            </div>
          </div>

          <div className="edu-hero-media-frame">
            {EDUCATION_HERO_IMAGE.src ? (
              <img
                src={EDUCATION_HERO_IMAGE.src}
                alt={EDUCATION_HERO_IMAGE.alt}
                className="edu-hero-media-photo"
              />
            ) : (
              <div
                className="edu-hero-media-placeholder"
                role="img"
                aria-label="Educational wellness photograph placeholder"
              >
                <span className="edu-hero-media-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <circle cx="8.5" cy="10" r="1.4" />
                    <path d="M21 15.5L16.2 11L11 16L8.2 13.5L3 18" />
                  </svg>
                </span>
                <span className="edu-hero-media-label">Image coming soon</span>
              </div>
            )}
          </div>
        </section>

        <section id="symptom-library" className="edu-card" aria-labelledby="symptom-library-title">
          <div className="edu-card-head">
            <span className="edu-eyebrow">Topic 01 · Interactive Guide</span>
            <h2 id="symptom-library-title" className="edu-section-title">
              Symptom Library
            </h2>
            <p className="edu-section-intro">
              Select a symptom to learn how it can feel, when it may occur, general self-care ideas, and when to check in with a healthcare provider.
            </p>
          </div>

          <div className="edu-symptom-tabs" role="group" aria-label="Symptoms">
            {SYMPTOMS.map((symptom) => (
              <button
                key={symptom.id}
                type="button"
                aria-pressed={symptom.id === activeSymptom.id}
                className={`edu-symptom-tab${
                  symptom.id === activeSymptom.id ? ' active' : ''
                }`}
                onClick={() => setSelectedSymptomId(symptom.id)}
              >
                {symptom.name}
              </button>
            ))}
          </div>

          <div className="edu-symptom-detail">
            <h3 className="edu-symptom-name">{activeSymptom.name}</h3>
            <div className="edu-detail-grid">
              <div className="edu-detail-box">
                <span className="edu-detail-label">What it can feel like</span>
                <p className="edu-detail-text">{activeSymptom.feelsLike}</p>
              </div>
              <div className="edu-detail-box">
                <span className="edu-detail-label">When it may occur</span>
                <p className="edu-detail-text">{activeSymptom.timing}</p>
              </div>
              <div className="edu-detail-box edu-detail-box-sage">
                <span className="edu-detail-label">General self-care</span>
                <p className="edu-detail-text">{activeSymptom.selfCare}</p>
              </div>
              <div className="edu-detail-box edu-detail-box-blush">
                <span className="edu-detail-label">When to seek medical advice</span>
                <p className="edu-detail-text">{activeSymptom.seekAdvice}</p>
              </div>
            </div>
          </div>
        </section>

        <section id="cycle-education" className="edu-card" aria-labelledby="cycle-education-title">
          <div className="edu-card-head">
            <span className="edu-eyebrow">Topic 02 · Cycle Overview</span>
            <h2 id="cycle-education-title" className="edu-section-title">
              Menstrual Cycle Education
            </h2>
            <p className="edu-section-intro">
              A menstrual cycle is commonly described in four phases. Cycle lengths and day-to-day experiences vary widely from person to person and month to month.
            </p>
          </div>

          <div className="edu-phases-grid">
            {CYCLE_PHASES.map((phase, idx) => (
              <article key={phase.name} className="edu-phase-card">
                <div className="edu-phase-head">
                  <span className="edu-phase-num">Phase 0{idx + 1}</span>
                  <h3 className="edu-phase-title">{phase.name}</h3>
                </div>
                <p className="edu-detail-text">
                  <strong>Hormonal shifts:</strong> {phase.hormones}
                </p>
                <p className="edu-detail-text">
                  <strong>Possible experiences:</strong> {phase.experiences}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section id="myth-fact" className="edu-card" aria-labelledby="myth-fact-title">
          <div className="edu-card-head">
            <span className="edu-eyebrow">Topic 03 · Evidence Check</span>
            <h2 id="myth-fact-title" className="edu-section-title">
              Myth vs Fact
            </h2>
            <p className="edu-section-intro">
              Click any card to reveal the evidence-conscious explanation.
            </p>
          </div>

          <div className="edu-myths-grid">
            {MYTH_FACT_CARDS.map((card) => {
              const isRevealed = Boolean(revealedMyths[card.id]);
              return (
                <button
                  key={card.id}
                  type="button"
                  className={`edu-myth-card${isRevealed ? ' revealed' : ''}`}
                  aria-expanded={isRevealed}
                  onClick={() => toggleMyth(card.id)}
                >
                  <div className="edu-myth-top">
                    <span className="edu-myth-badge">Myth</span>
                    <span className="edu-myth-hint">
                      {isRevealed ? 'Click to hide fact' : 'Click to reveal fact'}
                    </span>
                  </div>
                  <span className="edu-myth-statement">{card.myth}</span>
                  {isRevealed && <p className="edu-fact-box">{card.fact}</p>}
                </button>
              );
            })}
          </div>
        </section>

        <section id="seek-help" className="edu-card" aria-labelledby="seek-help-title">
          <div className="edu-card-head">
            <span className="edu-eyebrow">Topic 04 · Care Guidance</span>
            <h2 id="seek-help-title" className="edu-section-title">
              When to Seek Help
            </h2>
            <p className="edu-section-intro">
              Knowing when to seek prompt care versus scheduling a routine check-in can help you get the right support.
            </p>
          </div>

          <div className="edu-help-grid">
            <div className="edu-help-box edu-help-urgent">
              <h3 className="edu-help-title">Seek Prompt / Urgent Care</h3>
              <ul className="edu-help-list">
                <li>Sudden, severe pelvic or abdominal pain</li>
                <li>
                  Very heavy bleeding—especially soaking through a pad or tampon every hour for several consecutive hours—needs urgent medical assessment (do not wait if you feel severely unwell)
                </li>
                <li>
                  Dizziness, weakness, or fainting—especially alongside heavy bleeding—makes urgent medical assessment particularly important; seek care right away
                </li>
                <li>Fever accompanied by pelvic pain or unusual discharge</li>
              </ul>
            </div>

            <div className="edu-help-box edu-help-routine">
              <h3 className="edu-help-title">Schedule a Routine Appointment</h3>
              <ul className="edu-help-list">
                <li>Severe or gradually worsening menstrual pain</li>
                <li>Repeated bleeding or spotting between periods</li>
                <li>Persistent unusual discharge, odor, or irritation</li>
                <li>Cycles that frequently change length or skip unexpectedly</li>
              </ul>
            </div>
          </div>

          <p className="edu-disclaimer">
            This information is for general education only and does not diagnose any condition or replace personalized care from a qualified healthcare professional.
          </p>
        </section>
        </div>
      </div>
      <Footer />
    </>
  );
}
