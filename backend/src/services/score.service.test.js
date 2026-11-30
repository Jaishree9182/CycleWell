/**
 * Score Service Unit Test Suite
 * Covers CW-06A and CW-06B calculation contract and all refinement edge cases:
 * - 6 original CW-06A test cases
 * - Invalid cycle records exclusion
 * - Ongoing cycle grace period (denominator exclusion vs artificial points)
 * - Recommendation specificity (zero cycle vs missing period end vs missing notes)
 * - Duplicate daily logs on same calendar day (richness-based deterministic selection)
 * - Cycle length neutrality (varying cycle lengths have zero impact on score)
 */

const assert = require('assert');
const { calculateScore, isValidCycle, calculateLogRichness } = require('./score.service');

const runTests = async () => {
  console.log('Running Body Literacy Score Service Unit Tests...\n');
  const now = new Date(Date.UTC(2026, 10, 30)); // 2026-11-30

  const daysAgo = (days) => new Date(now.getTime() - days * 86400000);

  // -------------------------------------------------------------
  // Test Case 1: Zero-State New User (0 cycles, 0 logs)
  // -------------------------------------------------------------
  {
    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: now },
        cycles: [],
        logs: [],
      },
    });

    assert.strictEqual(res.score, 0, 'TC1: Score must be 0');
    assert.strictEqual(res.status, 'onboarding', 'TC1: Status must be onboarding');
    assert.strictEqual(res.tier, 'New Explorer (Establishing Baseline)', 'TC1: Tier must be New Explorer');
    assert.strictEqual(res.breakdown.consistency.score, 0);
    assert.strictEqual(res.breakdown.cycleAwareness.score, 0);
    assert.strictEqual(res.breakdown.symptomAwareness.score, 0);
    assert.strictEqual(res.breakdown.emotionalAwareness.score, 0);
    assert.strictEqual(res.recommendation.key, 'cycle_zero', 'TC1: Must prioritize zero-cycle recommendation');
    console.log('✔ TC-1: Zero-State New User passed.');
  }

  // -------------------------------------------------------------
  // Test Case 2: New User Day 3 (Active Period, Symptom-Free, Calm Mood)
  // In TC-2: Ongoing cycle is on day 4 (grace period applies: excluded from denominator)
  // Eligible cycles = 0 -> periodCompletenessScore = 0. Presence = 10, Notes = 0 -> cycleAwareness = 10.
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(2); // 3 days account age
    const activeCycle = {
      startDate: daysAgo(3), // cycle day 4 (grace period applies: excluded from denominator)
      isOngoing: true,
      periodEndDate: null,
      periodLength: null,
      notes: null,
    };
    const log1 = {
      date: daysAgo(1),
      flow: 'medium',
      mood: 'calm',
      symptoms: [],
      symptomFree: true,
    };

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles: [activeCycle],
        logs: [log1],
      },
    });

    assert.strictEqual(res.status, 'onboarding', 'TC2: Status must be onboarding (< 14 days)');
    assert.strictEqual(res.tier, 'New Explorer (Establishing Baseline)');
    assert.strictEqual(res.breakdown.consistency.score, 12, 'TC2: Consistency score 12');
    assert.strictEqual(
      res.breakdown.cycleAwareness.periodCompletenessScore,
      0,
      'TC2: Ongoing cycle in grace is excluded from denominator, score 0'
    );
    assert.strictEqual(res.breakdown.cycleAwareness.score, 10, 'TC2: Cycle awareness 10 (10 presence + 0 period + 0 notes)');
    assert.strictEqual(res.breakdown.symptomAwareness.score, 20, 'TC2: Symptoms 20 (symptomFree counts as observant)');
    assert.strictEqual(res.breakdown.emotionalAwareness.score, 20, 'TC2: Mood 20');
    assert.strictEqual(res.score, 62, 'TC2: Total score 62');
    assert.strictEqual(res.recommendation.key, 'consistency', 'TC2: Highest deficit is consistency');
    console.log('✔ TC-2: New User Day 3 passed.');
  }

  // -------------------------------------------------------------
  // Test Case 3: Regular Tracker (100 / 100 Mastery)
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(120);
    const cycles = [
      {
        startDate: daysAgo(20),
        periodEndDate: daysAgo(15),
        periodLength: 5,
        isOngoing: true,
        notes: 'Feeling balanced',
      },
      {
        startDate: daysAgo(48),
        endDate: daysAgo(21),
        periodEndDate: daysAgo(43),
        periodLength: 5,
        cycleLength: 28,
        isOngoing: false,
        notes: 'Normal flow',
      },
      {
        startDate: daysAgo(76),
        endDate: daysAgo(49),
        periodEndDate: daysAgo(71),
        periodLength: 5,
        cycleLength: 28,
        isOngoing: false,
      },
    ];

    const logs = [];
    for (let i = 1; i <= 14; i++) {
      logs.push({
        date: daysAgo(i * 2),
        flow: i <= 5 ? 'medium' : 'none',
        symptoms: i % 2 === 0 ? ['cramps'] : [],
        symptomFree: i % 2 !== 0,
        mood: 'happy',
      });
    }

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs,
      },
    });

    assert.strictEqual(res.status, 'active');
    assert.strictEqual(res.tier, 'Body Literacy Master');
    assert.strictEqual(res.breakdown.consistency.score, 35);
    assert.strictEqual(res.breakdown.cycleAwareness.score, 25);
    assert.strictEqual(res.breakdown.symptomAwareness.score, 20);
    assert.strictEqual(res.breakdown.emotionalAwareness.score, 20);
    assert.strictEqual(res.score, 100);
    assert.strictEqual(res.recommendation.key, 'mastery');
    console.log('✔ TC-3: Regular Tracker passed.');
  }

  // -------------------------------------------------------------
  // Test Case 4: PCOS / Irregular Tracker (Zero Penalty for Irregularity)
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(90);
    const cycles = [
      {
        startDate: daysAgo(42), // 42 days ongoing cycle
        periodEndDate: daysAgo(37),
        periodLength: 5,
        isOngoing: true,
        notes: 'PCOS cycle observation',
      },
      {
        startDate: daysAgo(96),
        endDate: daysAgo(43),
        periodEndDate: daysAgo(90),
        periodLength: 6,
        cycleLength: 53, // 53 day long cycle
        isOngoing: false,
      },
    ];

    const logs = [];
    for (let i = 1; i <= 13; i++) {
      logs.push({
        date: daysAgo(i * 2),
        flow: 'none',
        symptoms: [],
        symptomFree: true,
        mood: i <= 8 ? 'calm' : null,
      });
    }

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs,
      },
    });

    assert.strictEqual(res.status, 'active');
    assert.strictEqual(res.tier, 'Body Literacy Master');
    assert.strictEqual(res.breakdown.consistency.score, 35);
    assert.strictEqual(res.breakdown.cycleAwareness.score, 25);
    assert.strictEqual(res.breakdown.symptomAwareness.score, 20);
    assert.strictEqual(res.breakdown.emotionalAwareness.score, 20);
    assert.strictEqual(res.score, 100);
    assert.strictEqual(res.recommendation.key, 'mastery');
    console.log('✔ TC-4: PCOS / Irregular Tracker (Zero Penalty) passed.');
  }

  // -------------------------------------------------------------
  // Test Case 5: Symptoms Logged, Mood Skipped (Deficit Rule Verification)
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const cycles = [
      {
        startDate: daysAgo(25),
        periodEndDate: daysAgo(20),
        periodLength: 5,
        isOngoing: true,
        notes: null,
      },
      {
        startDate: daysAgo(55),
        endDate: daysAgo(26),
        periodEndDate: daysAgo(50),
        periodLength: 5,
        cycleLength: 29,
        isOngoing: false,
      },
    ];

    const logs = [];
    for (let i = 1; i <= 12; i++) {
      logs.push({
        date: daysAgo(i * 2),
        flow: 'none',
        symptoms: i <= 10 ? ['headache', 'cramps'] : [],
        symptomFree: i > 10,
        mood: i === 1 ? 'happy' : null,
      });
    }

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs,
      },
    });

    assert.strictEqual(res.status, 'active');
    assert.strictEqual(res.tier, 'Cycle Attuned');
    assert.strictEqual(res.breakdown.consistency.score, 35);
    assert.strictEqual(res.breakdown.cycleAwareness.score, 20);
    assert.strictEqual(res.breakdown.symptomAwareness.score, 20);
    assert.strictEqual(res.breakdown.emotionalAwareness.score, 3);
    assert.strictEqual(res.score, 78);
    assert.strictEqual(res.recommendation.key, 'mood', 'TC5: Mood deficit is largest');
    console.log('✔ TC-5: Symptoms Logged, Mood Skipped passed.');
  }

  // -------------------------------------------------------------
  // Test Case 6: Date Boundaries, Deduplication & Score Invariants
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(100);
    const logs = [
      { date: new Date(now.getTime() + 86400000), symptoms: ['acne'], mood: 'happy' }, // future date (ignored)
      { date: daysAgo(5), symptoms: ['cramps'], mood: 'calm' },
      { date: daysAgo(5), symptoms: ['headache'], mood: 'tired' }, // duplicate same day
      { date: daysAgo(40), symptoms: ['cramps'], mood: 'sad' }, // older than 30 days (ignored)
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles: [{ startDate: daysAgo(10), periodEndDate: daysAgo(5), isOngoing: true }],
        logs,
      },
    });

    assert.strictEqual(res.breakdown.consistency.daysLogged, 1, 'TC6: Only 1 valid distinct log day within 30-day window');
    assert(res.score >= 0 && res.score <= 100, 'TC6: Score bounded between 0 and 100');
    console.log('✔ TC-6: Date Boundaries, Deduplication & Score Range Invariants passed.');
  }

  // -------------------------------------------------------------
  // Test Case 7: Invalid Cycle Records Exclusion
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    // Include null cycle, missing startDate, invalid date string, and valid cycle
    const cycles = [
      null,
      {},
      { startDate: 'not-a-valid-date' },
      { startDate: null },
      { startDate: daysAgo(15), periodEndDate: daysAgo(10), isOngoing: true, notes: 'Valid cycle' },
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [{ date: daysAgo(1), mood: 'calm' }],
      },
    });

    assert.strictEqual(res.breakdown.cycleAwareness.hasCycle, true);
    assert.strictEqual(res.breakdown.cycleAwareness.score, 25, 'TC7: Only the 1 valid cycle is evaluated (10 + 10 + 5 = 25)');
    console.log('✔ TC-7: Invalid cycle records correctly excluded.');
  }

  // -------------------------------------------------------------
  // Test Case 8: Ongoing Cycle Grace Period & Denominator Handling
  // - Cycle 1: Ongoing on day 5 (within grace: excluded from denominator)
  // - Cycle 2: Completed, had periodEndDate (complete)
  // Total eligible = 1, completed = 1 -> periodCompletenessScore = 10
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const cycles = [
      {
        startDate: daysAgo(4), // Ongoing day 5 (grace period)
        isOngoing: true,
        periodEndDate: null,
      },
      {
        startDate: daysAgo(35),
        endDate: daysAgo(5),
        periodEndDate: daysAgo(30),
        periodLength: 5,
        isOngoing: false,
      },
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [],
      },
    });

    assert.strictEqual(
      res.breakdown.cycleAwareness.periodCompletenessScore,
      10,
      'TC8: Ongoing cycle in grace excluded from denominator; completed previous cycle gives 10/10'
    );
    console.log('✔ TC-8: Ongoing cycle grace period excludes from denominator properly.');
  }

  // -------------------------------------------------------------
  // Test Case 9: Ongoing Cycle Past Day 7 Missing Period End
  // - Ongoing on day 10 without period end -> eligible and incomplete
  // Total eligible = 1, completed = 0 -> periodCompletenessScore = 0
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const cycles = [
      {
        startDate: daysAgo(9), // Day 10 (past grace period)
        isOngoing: true,
        periodEndDate: null,
      },
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [],
      },
    });

    assert.strictEqual(
      res.breakdown.cycleAwareness.periodCompletenessScore,
      0,
      'TC9: Ongoing cycle past day 7 without period end is evaluated as incomplete'
    );
    console.log('✔ TC-9: Ongoing cycle past day 7 without period end evaluated as incomplete.');
  }

  // -------------------------------------------------------------
  // Test Case 10: Recommendation Specificity (Notes vs Period End vs Zero Cycle)
  // Case 10A: Period end is missing -> recommend period end (score < 85)
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const cycles = [
      {
        startDate: daysAgo(15), // Day 16, no period end (period completeness = 0)
        isOngoing: true,
        periodEndDate: null,
      },
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [
          // 8 logs with symptoms and mood (Consistency: 23/35 deficit 0.34, Cycle: 10/25 deficit 0.60, Symptoms: 20/20, Mood: 20/20)
          // Total Score: 23 + 10 + 20 + 20 = 73 (< 85, so deficit engine runs)
          ...Array.from({ length: 8 }, (_, i) => ({
            date: daysAgo(i + 1),
            symptoms: ['cramps'],
            mood: 'happy',
          })),
        ],
      },
    });

    assert.strictEqual(res.recommendation.key, 'cycle_period', 'TC10A: Must recommend recording period end date');
    console.log('✔ TC-10A: Recommendation specifies cycle_period when period end missing.');
  }

  // -------------------------------------------------------------
  // Case 10B: Period end is recorded, but cycle notes missing -> recommend cycle notes
  // -------------------------------------------------------------
  {
    // User in onboarding status (account age 10 days < 14) so deficit engine runs
    const userCreatedAt = daysAgo(9);
    const cycles = [
      {
        startDate: daysAgo(15),
        periodEndDate: daysAgo(10),
        periodLength: 5,
        isOngoing: true,
        notes: null, // missing notes (cycle notes = 0, cycle awareness = 20/25 deficit 0.20)
      },
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [
          // 4 logs with symptoms and mood (Consistency: 4/4 = 35/35, Symptoms: 20/20, Mood: 20/20)
          // Cycle awareness deficit: (25 - 20) / 25 = 0.20 (only and highest deficit)
          ...Array.from({ length: 4 }, (_, i) => ({
            date: daysAgo(i + 1),
            symptoms: ['cramps'],
            mood: 'happy',
          })),
        ],
      },
    });

    assert.strictEqual(res.status, 'onboarding', 'TC10B: User is onboarding so deficit engine determines recommendation');
    assert.strictEqual(res.recommendation.key, 'cycle_notes', 'TC10B: Must recommend cycle_notes when notes missing');
    console.log('✔ TC-10B: Recommendation specifies cycle_notes when notes missing.');
  }

  // -------------------------------------------------------------
  // Test Case 11: Duplicate Daily Logs on Same Calendar Day
  // Deterministic selection based on observational richness
  // Log A: { date: daysAgo(1), mood: 'calm' } (richness = 2)
  // Log B: { date: daysAgo(1), symptoms: ['cramps'], flow: 'medium', notes: 'Detailed log' } (richness = 10 + 6 + 3 = 19)
  // Evaluated window log must be Log B.
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const duplicateLogs = [
      { date: daysAgo(1), mood: 'calm' }, // Log A (less rich)
      { date: daysAgo(1), symptoms: ['cramps'], flow: 'medium', notes: 'Detailed log' }, // Log B (richer)
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles: [],
        logs: duplicateLogs,
      },
    });

    assert.strictEqual(res.breakdown.consistency.daysLogged, 1, 'TC11: Duplicate calendar day deduplicated to 1 day');
    assert.strictEqual(res.breakdown.symptomAwareness.score, 20, 'TC11: Richer log with symptoms and notes was chosen');
    console.log('✔ TC-11: Deterministic duplicate log resolution selects richer observation.');
  }

  // -------------------------------------------------------------
  // Test Case 12: Cycle Length Neutrality
  // Verify that varying cycle lengths (24 days, 35 days, 65 days) have zero impact on score
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(120);
    const logs = Array.from({ length: 12 }, (_, i) => ({
      date: daysAgo(i + 1),
      symptoms: ['cramps'],
      mood: 'happy',
    }));

    const cyclesStandard = [
      { startDate: daysAgo(60), periodLength: 5, cycleLength: 28, isOngoing: false, notes: 'A' },
      { startDate: daysAgo(28), periodLength: 5, cycleLength: 28, isOngoing: true, notes: 'B' },
    ];

    const cyclesPCOS = [
      { startDate: daysAgo(85), periodLength: 5, cycleLength: 65, isOngoing: false, notes: 'A' },
      { startDate: daysAgo(20), periodLength: 5, cycleLength: 55, isOngoing: true, notes: 'B' },
    ];

    const resStandard = await calculateScore({
      currentDate: now,
      mockData: { user: { createdAt: userCreatedAt }, cycles: cyclesStandard, logs },
    });

    const resPCOS = await calculateScore({
      currentDate: now,
      mockData: { user: { createdAt: userCreatedAt }, cycles: cyclesPCOS, logs },
    });

    assert.strictEqual(resStandard.score, resPCOS.score, 'TC12: Cycle length must never affect Body Literacy Score');
    assert.strictEqual(resStandard.breakdown.cycleAwareness.score, resPCOS.breakdown.cycleAwareness.score);
    console.log('✔ TC-12: Cycle length neutrality verified.');
  }

  // -------------------------------------------------------------
  // Test Case 13: Mastery Recommendation at Score >= 85 Regardless of Single Component Deficit
  // Active user scores 89 (Consistency: 35/35, Symptoms: 20/20, Mood: 20/20, Cycle: 14/25)
  // Even though cycle deficit is (25 - 14)/25 = 0.44 (> 0.05), active user with score >= 85 must receive mastery!
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const cycles = [
      {
        startDate: daysAgo(20), // Day 21 ongoing, no period end, no notes -> cycle score = 10
        isOngoing: true,
        periodEndDate: null,
      },
    ];

    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [
          // 12 logs with symptoms and mood (Consistency: 35/35, Symptoms: 20/20, Mood: 20/20)
          // Cycle awareness: 10/25 (deficit = 0.60, clearly > 0.05)
          // Total score: 35 + 10 + 20 + 20 = 85 (Tier: Body Literacy Master, Status: active)
          ...Array.from({ length: 12 }, (_, i) => ({
            date: daysAgo(i + 1),
            symptoms: ['cramps'],
            mood: 'happy',
          })),
        ],
      },
    });

    assert.strictEqual(res.score, 85, 'TC13: Score is exactly 85');
    assert.strictEqual(res.status, 'active');
    assert.strictEqual(
      res.recommendation.key,
      'mastery',
      'TC13: Must receive mastery recommendation at score >= 85 despite cycle deficit > 0.05'
    );
    console.log('✔ TC-13: Mastery recommendation awarded at score >= 85 regardless of single component deficit.');
  }

  // -------------------------------------------------------------
  // Test Case 14: Cycle Recommendations Never Suggest Already Complete Information
  // When period is complete and notes exist, cycle awareness has 0 deficit
  // If cycle is evaluated, it never suggests cycle_period or cycle_notes when both are complete
  // -------------------------------------------------------------
  {
    const userCreatedAt = daysAgo(60);
    const cycles = [
      {
        startDate: daysAgo(20),
        periodEndDate: daysAgo(15),
        periodLength: 5,
        isOngoing: true,
        notes: 'Already complete cycle',
      },
    ];

    // 6 logs, no mood (Consistency: 18/35 deficit 0.485, Mood: 0/20 deficit 1.0, Cycle: 25/25 deficit 0)
    const res = await calculateScore({
      currentDate: now,
      mockData: {
        user: { createdAt: userCreatedAt },
        cycles,
        logs: [
          ...Array.from({ length: 6 }, (_, i) => ({
            date: daysAgo(i + 1),
            symptoms: ['cramps'],
            mood: null,
          })),
        ],
      },
    });

    assert.notStrictEqual(res.recommendation.key, 'cycle_period', 'TC14: Never suggest period end when complete');
    assert.notStrictEqual(res.recommendation.key, 'cycle_notes', 'TC14: Never suggest cycle notes when complete');
    assert.strictEqual(res.recommendation.key, 'mood', 'TC14: Mood deficit is largest (1.0)');
    console.log('✔ TC-14: Cycle recommendations never suggest already complete information.');
  }

  console.log('\nAll 14 Body Literacy Score Service Unit Tests Passed Successfully!\n');
};

runTests().catch((err) => {
  console.error('Test failure:', err);
  process.exit(1);
});
