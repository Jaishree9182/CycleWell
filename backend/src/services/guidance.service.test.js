/**
 * Lifestyle Guidance Service Unit Tests (CW-10A)
 */

const assert = require('assert');
const { generateLifestyleGuidance, EDUCATIONAL_DISCLAIMER } = require('./guidance.service');

const MS_PER_DAY = 86400000;

async function runTests() {
  console.log('Running Lifestyle Guidance Service Unit Tests...\n');
  const now = new Date(Date.UTC(2026, 10, 30)); // 2026-11-30
  const daysAgo = (days) => new Date(now.getTime() - days * MS_PER_DAY);

  const assertCommonShape = (res, label) => {
    assert.ok(res && typeof res === 'object', `${label}: result must be an object`);
    assert.ok(res.phase && typeof res.phase.label === 'string', `${label}: phase.label required`);
    assert.ok(typeof res.phase.confidenceNote === 'string', `${label}: confidenceNote required`);
    assert.ok(res.focusAreas && typeof res.focusAreas === 'object', `${label}: focusAreas required`);
    assert.ok(typeof res.focusAreas.nutrition === 'string', `${label}: nutrition required`);
    assert.ok(typeof res.focusAreas.movement === 'string', `${label}: movement required`);
    assert.ok(typeof res.focusAreas.sleepRecovery === 'string', `${label}: sleepRecovery required`);
    assert.ok(typeof res.focusAreas.stress === 'string', `${label}: stress required`);
    assert.ok(Array.isArray(res.symptomSuggestions), `${label}: symptomSuggestions must be array`);
    assert.ok(res.foodRecommendations && typeof res.foodRecommendations === 'object', `${label}: foodRecommendations required`);
    assert.ok(typeof res.foodRecommendations.title === 'string' && res.foodRecommendations.title.length > 0, `${label}: foodRecommendations.title required`);
    assert.ok(Array.isArray(res.foodRecommendations.foods) && res.foodRecommendations.foods.length > 0, `${label}: foodRecommendations.foods must be non-empty array`);
    assert.ok(typeof res.foodRecommendations.nutritionalBenefits === 'string' && res.foodRecommendations.nutritionalBenefits.length > 0, `${label}: nutritionalBenefits required`);
    assert.ok(typeof res.foodRecommendations.hydrationTip === 'string' && res.foodRecommendations.hydrationTip.length > 0, `${label}: hydrationTip required`);
    assert.ok(typeof res.foodRecommendations.mealIdea === 'string' && res.foodRecommendations.mealIdea.length > 0, `${label}: mealIdea required`);

    const foodText = JSON.stringify(res.foodRecommendations).toLowerCase();
    for (const forbidden of ['treat pcos', 'cure', 'prevent disease', 'regulate hormones', 'supplement', 'detox', 'fasting']) {
      assert.ok(!foodText.includes(forbidden), `${label}: foodRecommendations must not contain "${forbidden}"`);
    }

    assert.ok(res.seedCyclingGuidance && typeof res.seedCyclingGuidance === 'object', `${label}: seedCyclingGuidance required`);
    assert.ok(typeof res.seedCyclingGuidance.title === 'string' && res.seedCyclingGuidance.title.length > 0, `${label}: seedCyclingGuidance.title required`);
    assert.ok(typeof res.seedCyclingGuidance.phaseAssociation === 'string' && res.seedCyclingGuidance.phaseAssociation.length > 0, `${label}: phaseAssociation required`);
    assert.ok(Array.isArray(res.seedCyclingGuidance.seeds) && res.seedCyclingGuidance.seeds.length > 0, `${label}: seeds must be non-empty array`);
    assert.ok(typeof res.seedCyclingGuidance.traditionalContext === 'string' && res.seedCyclingGuidance.traditionalContext.length > 0, `${label}: traditionalContext required`);
    assert.ok(typeof res.seedCyclingGuidance.evidenceAndSafetyNote === 'string' && res.seedCyclingGuidance.evidenceAndSafetyNote.includes('limited'), `${label}: evidenceAndSafetyNote must note limited evidence`);
    assert.ok(res.seedCyclingGuidance.evidenceAndSafetyNote.toLowerCase().includes('allergies'), `${label}: evidenceAndSafetyNote must include allergy caution`);

    const seedText = JSON.stringify(res.seedCyclingGuidance).toLowerCase();
    for (const forbidden of ['balances hormones', 'induces ovulation', 'regulates periods', 'treats pcos', 'supplement', 'detox', 'fasting']) {
      assert.ok(!seedText.includes(forbidden), `${label}: seedCyclingGuidance must not contain "${forbidden}"`);
    }

    assert.strictEqual(res.disclaimer, EDUCATIONAL_DISCLAIMER, `${label}: disclaimer must match`);
  };

  // 1. Regular cycle with sufficient data
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
          healthPreferences: { preferenceStatus: 'NONE', conditions: [] },
        },
        cycles: [{ startDate: daysAgo(7), isOngoing: true, periodLength: 5 }], // Day 8 -> follicular
        logs: [{ date: daysAgo(1), symptoms: ['fatigue'] }],
      },
    });
    assertCommonShape(res, 'TC1');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.key, 'follicular');
    assert.strictEqual(res.phase.cycleDay, 8);
    assert.strictEqual(res.phase.isEstimated, true);
    assert.strictEqual(res.symptomSuggestions.length, 1);
    console.log('✔ TC-1: Regular cycle with sufficient data passed.');
  }

  // 2. PCOS preference -> cycle-day-agnostic
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
          healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['PCOS'] },
        },
        cycles: [{ startDate: daysAgo(10), isOngoing: true }],
        logs: [],
      },
    });
    assertCommonShape(res, 'TC2');
    assert.strictEqual(res.mode, 'cycle_day_agnostic');
    assert.strictEqual(res.phase.key, 'general_wellness');
    assert.strictEqual(res.phase.isEstimated, false);
    assert.strictEqual(res.phase.cycleDay, null);
    console.log('✔ TC-2: PCOS preference triggers cycle-day-agnostic guidance passed.');
  }

  // 3. Irregular cycle preference -> cycle-day-agnostic
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['IRREGULAR_CYCLES'] },
        },
        cycles: [{ startDate: daysAgo(13), isOngoing: true }],
        logs: [],
      },
    });
    assertCommonShape(res, 'TC3');
    assert.strictEqual(res.mode, 'cycle_day_agnostic');
    assert.strictEqual(res.phase.isEstimated, false);
    console.log('✔ TC-3: Irregular cycle preference triggers cycle-day-agnostic guidance passed.');
  }

  // 4. NONE preference -> normal phase estimation, not treated as condition
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
          healthPreferences: { preferenceStatus: 'NONE', conditions: ['PCOS'] }, // ignored when NONE
        },
        cycles: [{ startDate: daysAgo(2), isOngoing: true }], // Day 3 -> menstrual
        logs: [],
      },
    });
    assertCommonShape(res, 'TC4');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.key, 'menstrual');
    console.log('✔ TC-4: NONE preference passed.');
  }

  // 5. PREFER_NOT_TO_SAY -> no condition-specific assumptions
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          healthPreferences: { preferenceStatus: 'PREFER_NOT_TO_SAY', conditions: ['PCOS'] },
        },
        cycles: [{ startDate: daysAgo(20), isOngoing: true }], // Day 21 -> luteal
        logs: [],
      },
    });
    assertCommonShape(res, 'TC5');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.key, 'luteal');
    console.log('✔ TC-5: PREFER_NOT_TO_SAY passed.');
  }

  // 6. NOT_SET -> no condition-specific assumptions
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          healthPreferences: { preferenceStatus: 'NOT_SET', conditions: [] },
        },
        cycles: [{ startDate: daysAgo(13), isOngoing: true }], // Day 14 -> ovulatory_window
        logs: [],
      },
    });
    assertCommonShape(res, 'TC6');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.key, 'ovulatory_window');
    console.log('✔ TC-6: NOT_SET passed.');
  }

  // 7. No active cycle -> general guidance
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(40), isOngoing: false }],
        logs: [],
      },
    });
    assertCommonShape(res, 'TC7');
    assert.strictEqual(res.mode, 'general_guidance');
    assert.strictEqual(res.phase.key, 'general_wellness');
    assert.strictEqual(res.phase.cycleDay, null);
    console.log('✔ TC-7: No active cycle passed.');
  }

  // 8. Missing cycle settings -> defaults safely (28 / 5)
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {},
        cycles: [{ startDate: daysAgo(3), isOngoing: true }], // Day 4 -> menstrual (default 5)
        logs: [],
      },
    });
    assertCommonShape(res, 'TC8');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.key, 'menstrual');
    console.log('✔ TC-8: Missing cycle settings passed.');
  }

  // 9. Extended cycle -> pauses phase estimation
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(34), isOngoing: true }], // Day 35 > 28
        logs: [],
      },
    });
    assertCommonShape(res, 'TC9');
    assert.strictEqual(res.mode, 'general_guidance');
    assert.strictEqual(res.phase.key, 'extended_cycle');
    assert.strictEqual(res.phase.isEstimated, false);
    assert.strictEqual(res.phase.cycleDay, 35);
    console.log('✔ TC-9: Extended cycle passed.');
  }

  // 10. Recent symptom prioritization (newest first, deduplicated, ignores > 7 days old)
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {},
        cycles: [],
        logs: [
          { date: daysAgo(10), symptoms: ['acne'] }, // too old
          { date: daysAgo(3), symptoms: ['bloating', 'cramps'] },
          { date: daysAgo(0), symptoms: ['cramps', 'fatigue'] }, // newest
        ],
      },
    });
    assertCommonShape(res, 'TC10');
    const keys = res.symptomSuggestions.map((s) => s.symptom);
    assert.deepStrictEqual(keys, ['cramps', 'fatigue', 'bloating']);
    console.log('✔ TC-10: Recent symptom prioritization passed.');
  }

  // 11. Empty daily logs
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: { user: {}, cycles: [], logs: [] },
    });
    assertCommonShape(res, 'TC11');
    assert.deepStrictEqual(res.symptomSuggestions, []);
    console.log('✔ TC-11: Empty daily logs passed.');
  }

  // 12. Malformed or missing input
  {
    const res = await generateLifestyleGuidance({
      currentDate: 'not-a-date',
      mockData: {
        user: null,
        cycles: [null, { startDate: 'invalid', isOngoing: true }],
        logs: [null, { date: 'bad-date', symptoms: ['cramps', 123] }],
      },
    });
    assertCommonShape(res, 'TC12');
    assert.strictEqual(res.mode, 'general_guidance');
    assert.deepStrictEqual(res.symptomSuggestions, []);
    console.log('✔ TC-12: Malformed or missing input passed.');
  }

  // 13. Future cycle start date -> general_guidance
  {
    const tomorrow = new Date(now.getTime() + MS_PER_DAY);
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: tomorrow, isOngoing: true }],
        logs: [],
      },
    });
    assertCommonShape(res, 'TC13');
    assert.strictEqual(res.mode, 'general_guidance');
    assert.strictEqual(res.phase.key, 'general_wellness');
    assert.strictEqual(res.phase.cycleDay, null);
    assert.strictEqual(res.phase.isEstimated, false);
    console.log('✔ TC-13: Future cycle start date passed.');
  }

  // 14. Minimum cycle length of 15 days with period length 5
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 15, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(6), isOngoing: true, periodLength: 5 }], // Day 7 -> ovulatory_window (6..8)
        logs: [],
      },
    });
    assertCommonShape(res, 'TC14');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.cycleDay, 7);
    assert.strictEqual(res.phase.key, 'ovulatory_window');
    console.log('✔ TC-14: Minimum cycle length (15 days) passed.');
  }

  // 15. Maximum cycle length of 60 days
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 60, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(55), isOngoing: true }], // Day 56 -> luteal
        logs: [],
      },
    });
    assertCommonShape(res, 'TC15');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.cycleDay, 56);
    assert.strictEqual(res.phase.key, 'luteal');
    console.log('✔ TC-15: Maximum cycle length (60 days) passed.');
  }

  // 16. Explicitly selected SEVERE_PMS produces supportive guidance
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: {
          cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
          healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['SEVERE_PMS'] },
        },
        cycles: [{ startDate: daysAgo(20), isOngoing: true }], // Day 21 -> luteal
        logs: [],
      },
    });
    assertCommonShape(res, 'TC16');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.key, 'luteal');
    assert.ok(
      res.focusAreas.stress.includes('intense pre-period shifts'),
      'TC16: SEVERE_PMS should include gentle supportive stress guidance'
    );
    console.log('✔ TC-16: SEVERE_PMS supportive guidance passed.');
  }

  // 17. Older ongoing cycle identified even when newer completed cycles exist
  {
    const res = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [
          { startDate: daysAgo(2), isOngoing: false },
          { startDate: daysAgo(5), isOngoing: false },
          { startDate: daysAgo(8), isOngoing: false },
          { startDate: daysAgo(11), isOngoing: false },
          { startDate: daysAgo(14), isOngoing: false },
          { startDate: daysAgo(20), isOngoing: true }, // Older ongoing cycle
        ],
        logs: [],
      },
    });
    assertCommonShape(res, 'TC17');
    assert.strictEqual(res.mode, 'phase_estimated');
    assert.strictEqual(res.phase.cycleDay, 21);
    assert.strictEqual(res.phase.key, 'luteal');
    console.log('✔ TC-17: Older ongoing cycle identified passed.');
  }

  // 18. CW-11: Distinct foodRecommendations across all 4 estimated phases
  {
    const menstrual = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(1), isOngoing: true }],
        logs: [],
      },
    });
    const follicular = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(8), isOngoing: true }],
        logs: [],
      },
    });
    const ovulatory = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(13), isOngoing: true }],
        logs: [],
      },
    });
    const luteal = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(21), isOngoing: true }],
        logs: [],
      },
    });

    assertCommonShape(menstrual, 'TC18-menstrual');
    assertCommonShape(follicular, 'TC18-follicular');
    assertCommonShape(ovulatory, 'TC18-ovulatory');
    assertCommonShape(luteal, 'TC18-luteal');

    const titles = new Set([
      menstrual.foodRecommendations.title,
      follicular.foodRecommendations.title,
      ovulatory.foodRecommendations.title,
      luteal.foodRecommendations.title,
    ]);
    assert.strictEqual(titles.size, 4, 'TC18: All 4 phases must have distinct food recommendation titles');
    console.log('✔ TC-18: All 4 estimated phases have distinct foodRecommendations passed.');
  }

  // 19. CW-12: Seed cycling follicular vs luteal vs general/extended
  {
    const follicular = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(8), isOngoing: true }],
        logs: [],
      },
    });
    const luteal = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(21), isOngoing: true }],
        logs: [],
      },
    });
    const pcos = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['PCOS'] } },
        cycles: [{ startDate: daysAgo(8), isOngoing: true }],
        logs: [],
      },
    });
    const extended = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(34), isOngoing: true }],
        logs: [],
      },
    });

    assert.notStrictEqual(
      follicular.seedCyclingGuidance.phaseAssociation,
      luteal.seedCyclingGuidance.phaseAssociation,
      'TC19: Follicular and luteal seed cycling phaseAssociation must be distinct'
    );
    assert.ok(
      follicular.seedCyclingGuidance.seeds.some((s) => s.name.includes('Flaxseeds')),
      'TC19: Follicular must include Flaxseeds'
    );
    assert.ok(
      luteal.seedCyclingGuidance.seeds.some((s) => s.name.includes('Sesame')),
      'TC19: Luteal must include Sesame Seeds'
    );
    assert.strictEqual(
      pcos.seedCyclingGuidance.phaseAssociation,
      'Cycle-Day Independent Overview',
      'TC19: PCOS must receive cycle-day-independent seed cycling overview'
    );
    assert.strictEqual(
      extended.seedCyclingGuidance.phaseAssociation,
      'Cycle-Day Independent Overview',
      'TC19: Extended cycle must receive cycle-day-independent seed cycling overview'
    );

    const menstrual = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(1), isOngoing: true }],
        logs: [],
      },
    });
    const ovulatory = await generateLifestyleGuidance({
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 } },
        cycles: [{ startDate: daysAgo(13), isOngoing: true }],
        logs: [],
      },
    });

    assert.strictEqual(
      menstrual.seedCyclingGuidance.phaseAssociation,
      'Cycle-Day Independent Overview',
      'TC19: Menstrual phase must receive cycle-day-independent seed cycling overview'
    );
    assert.strictEqual(
      ovulatory.seedCyclingGuidance.phaseAssociation,
      'Cycle-Day Independent Overview',
      'TC19: Ovulatory window must receive cycle-day-independent seed cycling overview'
    );
    console.log('✔ TC-19: Seed cycling follicular, luteal, menstrual, ovulatory, PCOS, and extended cycle passed.');
  }

  console.log('\nAll 19 Lifestyle Guidance Service Unit Tests passed!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
