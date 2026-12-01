/**
 * Cycle Prediction & Anomaly Detection Service Unit Tests (CW-17 – Phase 1)
 */

const assert = require('assert');
const {
  computeCyclePrediction,
  detectCycleAnomalies,
  analyzeCycleIntelligence,
  PREDICTION_DISCLAIMER,
  ANOMALY_DISCLAIMER,
} = require('./prediction.service');

const MS_PER_DAY = 86400000;

async function runTests() {
  console.log('Running CW-17 Prediction & Anomaly Detection Unit Tests...\n');

  const now = new Date(Date.UTC(2026, 11, 1)); // 2026-12-01
  const daysAgo = (days) => new Date(now.getTime() - days * MS_PER_DAY);

  // 1. Regular cycle history (4 consistent cycles -> high confidence + ovulation estimate + zero anomalies)
  {
    const cycles = [
      { startDate: daysAgo(99), periodLength: 5, isOngoing: false },
      { startDate: daysAgo(71), periodLength: 5, isOngoing: false }, // 28
      { startDate: daysAgo(42), periodLength: 5, isOngoing: false }, // 29
      { startDate: daysAgo(14), periodLength: 5, isOngoing: true },  // 28 -> avg ~28.3 -> est 28
    ];

    const prediction = computeCyclePrediction({ cycles, user: {}, currentDate: now });
    const anomalies = detectCycleAnomalies({ cycles, logs: [], user: {}, currentDate: now });

    assert.strictEqual(prediction.available, true);
    assert.strictEqual(prediction.confidence, 'high');
    assert.strictEqual(prediction.estimatedCycleLength, 28);
    assert.strictEqual(prediction.predictedNextStart, '2026-12-15');
    assert.strictEqual(prediction.daysUntilNextStart, 14);
    assert.strictEqual(prediction.estimatedWindow.marginDays, 1);
    assert.strictEqual(prediction.estimatedWindow.startDate, '2026-12-14');
    assert.strictEqual(prediction.estimatedWindow.endDate, '2026-12-16');
    assert.strictEqual(prediction.ovulationEstimate.available, true);
    assert.strictEqual(prediction.ovulationEstimate.isUncertain, true);
    assert.strictEqual(prediction.ovulationEstimate.informationalOnly, true);
    assert.strictEqual(prediction.disclaimer, PREDICTION_DISCLAIMER);
    assert.strictEqual(anomalies.length, 0);
    console.log('✔ TC-01: Regular cycle history passed.');
  }

  // 2. Insufficient history (0 cycles and 1 cycle -> paused, never invents fallback prediction)
  {
    const zeroPred = computeCyclePrediction({
      cycles: [],
      user: { cycleSettings: { averageCycleLength: 28 } },
      currentDate: now,
    });
    assert.strictEqual(zeroPred.available, false);
    assert.strictEqual(zeroPred.confidence, 'paused');
    assert.strictEqual(zeroPred.predictedNextStart, null);
    assert.strictEqual(zeroPred.ovulationEstimate.available, false);

    const onePred = computeCyclePrediction({
      cycles: [{ startDate: daysAgo(10), isOngoing: true }],
      user: { cycleSettings: { averageCycleLength: 28 } },
      currentDate: now,
    });
    assert.strictEqual(onePred.available, false);
    assert.strictEqual(onePred.confidence, 'paused');
    assert.strictEqual(onePred.reason, 'insufficient_history');
    assert.strictEqual(onePred.predictedNextStart, null);

    // 1 cycle with only 10 days should not falsely raise any delayed anomaly
    const oneAnom = detectCycleAnomalies({
      cycles: [{ startDate: daysAgo(10), isOngoing: true }],
      logs: [],
      user: { cycleSettings: { averageCycleLength: 28 } },
      currentDate: now,
    });
    assert.strictEqual(oneAnom.length, 0);
    console.log('✔ TC-02: Insufficient history (0 and 1 cycle) passed.');
  }

  // 3. Irregular cycle history (extreme variability > 15 days pauses predictions cleanly)
  {
    const cycles = [
      { startDate: daysAgo(90), isOngoing: false },
      { startDate: daysAgo(68), isOngoing: false }, // 22
      { startDate: daysAgo(25), isOngoing: false }, // 43 (long)
      { startDate: daysAgo(5), isOngoing: true },   // 20 (short) -> range 23 days
    ];
    const prediction = computeCyclePrediction({ cycles, user: {}, currentDate: now });
    assert.strictEqual(prediction.available, false);
    assert.strictEqual(prediction.confidence, 'paused');
    assert.strictEqual(prediction.reason, 'high_variability');
    assert.strictEqual(prediction.predictedNextStart, null);
    assert.strictEqual(prediction.ovulationEstimate.available, false);
    console.log('✔ TC-03: Irregular cycle history pauses unreliable prediction passed.');
  }

  // 4. Short cycles (< 21 days)
  {
    const cycles = [
      { startDate: daysAgo(45), isOngoing: false },
      { startDate: daysAgo(26), isOngoing: false }, // 19 days
      { startDate: daysAgo(7), isOngoing: true },   // 19 days
    ];
    const anomalies = detectCycleAnomalies({ cycles, logs: [], user: {}, currentDate: now });
    const shortAlert = anomalies.find((a) => a.code === 'SHORT_CYCLE_INTERVAL');
    assert.ok(shortAlert, 'SHORT_CYCLE_INTERVAL alert expected');
    assert.strictEqual(shortAlert.severity, 'attention');
    assert.strictEqual(shortAlert.metrics.shortestDays, 19);
    assert.strictEqual(shortAlert.metrics.count, 2);
    assert.strictEqual(shortAlert.disclaimer, ANOMALY_DISCLAIMER);
    console.log('✔ TC-04: Short cycle detection passed.');
  }

  // 5. Long cycles (> 35 days)
  {
    const cycles = [
      { startDate: daysAgo(92), isOngoing: false },
      { startDate: daysAgo(50), isOngoing: false }, // 42 days
      { startDate: daysAgo(10), isOngoing: true },  // 40 days
    ];
    const anomalies = detectCycleAnomalies({ cycles, logs: [], user: {}, currentDate: now });
    const longAlert = anomalies.find((a) => a.code === 'LONG_CYCLE_INTERVAL');
    assert.ok(longAlert, 'LONG_CYCLE_INTERVAL alert expected');
    assert.strictEqual(longAlert.severity, 'attention');
    assert.strictEqual(longAlert.metrics.longestDays, 42);
    assert.strictEqual(longAlert.metrics.count, 2);
    assert.strictEqual(longAlert.disclaimer, ANOMALY_DISCLAIMER);
    console.log('✔ TC-05: Long cycle detection passed.');
  }

  // 6. High cycle-length variability (range >= 8 days within 21-35 yields low confidence + variability alert)
  {
    const cycles = [
      { startDate: daysAgo(88), isOngoing: false },
      { startDate: daysAgo(65), isOngoing: false }, // 23
      { startDate: daysAgo(32), isOngoing: false }, // 33
      { startDate: daysAgo(8), isOngoing: true },   // 24 -> range 10 (moderate-to-wide, not extreme)
    ];
    const prediction = computeCyclePrediction({ cycles, user: {}, currentDate: now });
    assert.strictEqual(prediction.available, true);
    assert.strictEqual(prediction.confidence, 'low');
    assert.strictEqual(prediction.ovulationEstimate.available, false);
    assert.ok(prediction.estimatedWindow.marginDays >= 4);

    const anomalies = detectCycleAnomalies({ cycles, logs: [], user: {}, currentDate: now });
    const varAlert = anomalies.find((a) => a.code === 'HIGH_CYCLE_VARIABILITY');
    assert.ok(varAlert, 'HIGH_CYCLE_VARIABILITY alert expected');
    assert.strictEqual(varAlert.metrics.rangeDays, 10);
    console.log('✔ TC-06: High cycle-length variability passed.');
  }

  // 7. PCOS preference -> predictions paused cleanly and no harsh penalty/alarmism
  {
    const user = {
      healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['PCOS'] },
    };
    const cycles = [
      { startDate: daysAgo(90), isOngoing: false },
      { startDate: daysAgo(52), isOngoing: false }, // 38
      { startDate: daysAgo(12), isOngoing: true },  // 40
    ];
    const prediction = computeCyclePrediction({ cycles, user, currentDate: now });
    assert.strictEqual(prediction.available, false);
    assert.strictEqual(prediction.confidence, 'paused');
    assert.strictEqual(prediction.reason, 'irregular_or_pcos_preference');
    assert.strictEqual(prediction.predictedNextStart, null);
    assert.strictEqual(prediction.ovulationEstimate.available, false);

    const anomalies = detectCycleAnomalies({ cycles, logs: [], user, currentDate: now });
    const longAlert = anomalies.find((a) => a.code === 'LONG_CYCLE_INTERVAL');
    assert.ok(longAlert);
    assert.strictEqual(longAlert.severity, 'info', 'PCOS user receives non-alarmist info severity');
    console.log('✔ TC-07: PCOS preference safeguard passed.');
  }

  // 8. IRREGULAR_CYCLES preference -> predictions paused cleanly
  {
    const user = {
      healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['IRREGULAR_CYCLES'] },
    };
    const cycles = [
      { startDate: daysAgo(70), isOngoing: false },
      { startDate: daysAgo(42), isOngoing: false },
      { startDate: daysAgo(14), isOngoing: true },
    ];
    const prediction = computeCyclePrediction({ cycles, user, currentDate: now });
    assert.strictEqual(prediction.available, false);
    assert.strictEqual(prediction.confidence, 'paused');
    assert.strictEqual(prediction.reason, 'irregular_or_pcos_preference');
    console.log('✔ TC-08: IRREGULAR_CYCLES preference safeguard passed.');
  }

  // 9. Delayed ongoing cycle
  {
    const cycles = [
      { startDate: daysAgo(96), isOngoing: false },
      { startDate: daysAgo(68), isOngoing: false }, // 28
      { startDate: daysAgo(40), isOngoing: true },  // 28, currently on Day 41
    ];
    const prediction = computeCyclePrediction({ cycles, user: {}, currentDate: now });
    assert.strictEqual(prediction.available, false);
    assert.strictEqual(prediction.confidence, 'paused');
    assert.strictEqual(prediction.reason, 'cycle_extended');

    const anomalies = detectCycleAnomalies({ cycles, logs: [], user: {}, currentDate: now });
    const delayed = anomalies.find((a) => a.code === 'DELAYED_ONGOING_CYCLE');
    assert.ok(delayed, 'DELAYED_ONGOING_CYCLE alert expected');
    assert.strictEqual(delayed.metrics.currentCycleDay, 41);
    assert.strictEqual(delayed.severity, 'info');
    console.log('✔ TC-09: Delayed ongoing cycle passed.');
  }

  // 10. Prolonged bleeding (> 8 days via cycle record AND via consecutive daily logs)
  {
    const cycleRecordCase = detectCycleAnomalies({
      cycles: [{ startDate: daysAgo(12), periodLength: 10, isOngoing: true }],
      logs: [],
      user: {},
      currentDate: now,
    });
    const prolongedA = cycleRecordCase.find((a) => a.code === 'PROLONGED_BLEEDING');
    assert.ok(prolongedA);
    assert.strictEqual(prolongedA.severity, 'attention');
    assert.strictEqual(prolongedA.metrics.longestBleedingDays, 10);

    const consecutiveLogs = Array.from({ length: 9 }, (_, i) => ({
      date: daysAgo(10 - i),
      flow: i < 2 ? 'light' : 'medium',
    }));
    const logsCase = detectCycleAnomalies({
      cycles: [{ startDate: daysAgo(10), isOngoing: true }],
      logs: consecutiveLogs,
      user: {},
      currentDate: now,
    });
    const prolongedB = logsCase.find((a) => a.code === 'PROLONGED_BLEEDING');
    assert.ok(prolongedB);
    assert.strictEqual(prolongedB.metrics.fromConsecutiveLogsDays, 9);

    // Non-consecutive 5-day + 5-day logs must NOT trigger prolonged bleeding
    const separateLogs = [
      ...Array.from({ length: 5 }, (_, i) => ({ date: daysAgo(35 - i), flow: 'medium' })),
      ...Array.from({ length: 5 }, (_, i) => ({ date: daysAgo(7 - i), flow: 'medium' })),
    ];
    const noProlonged = detectCycleAnomalies({
      cycles: [],
      logs: separateLogs,
      user: {},
      currentDate: now,
    });
    assert.ok(!noProlonged.some((a) => a.code === 'PROLONGED_BLEEDING'));
    console.log('✔ TC-10: Prolonged bleeding passed.');
  }

  // 11. Consecutive heavy-flow logs (>= 3 consecutive days triggers; non-consecutive does not)
  {
    const heavyStreakLogs = [
      { date: daysAgo(6), flow: 'heavy' },
      { date: daysAgo(5), flow: 'heavy' },
      { date: daysAgo(4), flow: 'heavy' },
    ];
    const anomalies = detectCycleAnomalies({
      cycles: [{ startDate: daysAgo(6), isOngoing: true }],
      logs: heavyStreakLogs,
      user: {},
      currentDate: now,
    });
    const heavyAlert = anomalies.find((a) => a.code === 'CONSECUTIVE_HEAVY_FLOW');
    assert.ok(heavyAlert);
    assert.strictEqual(heavyAlert.severity, 'attention');
    assert.strictEqual(heavyAlert.metrics.consecutiveDays, 3);

    const nonConsecutiveHeavy = [
      { date: daysAgo(10), flow: 'heavy' },
      { date: daysAgo(8), flow: 'heavy' },
      { date: daysAgo(5), flow: 'heavy' },
    ];
    const noneHeavy = detectCycleAnomalies({
      cycles: [],
      logs: nonConsecutiveHeavy,
      user: {},
      currentDate: now,
    });
    assert.ok(!noneHeavy.some((a) => a.code === 'CONSECUTIVE_HEAVY_FLOW'));
    console.log('✔ TC-11: Consecutive heavy-flow logs passed.');
  }

  // 12. Duplicate cycle start dates (deduplicated cleanly; two identical dates stay insufficient history)
  {
    const dupCycles = [
      { startDate: daysAgo(20).toISOString(), isOngoing: false },
      { startDate: new Date(Date.UTC(2026, 10, 11, 18, 30)).toISOString(), isOngoing: true }, // same UTC calendar day 2026-11-11
    ];
    const prediction = computeCyclePrediction({
      cycles: dupCycles,
      user: {},
      currentDate: now,
    });
    assert.strictEqual(prediction.available, false);
    assert.strictEqual(prediction.confidence, 'paused');
    assert.strictEqual(prediction.reason, 'insufficient_history');

    // Verify 2 distinct dates + 1 duplicate interval produce moderate/low 1-interval result instead of fake 0-day interval
    const twoDistinctWithDup = [
      { startDate: daysAgo(38), isOngoing: false },
      { startDate: daysAgo(10), isOngoing: false },
      { startDate: daysAgo(10), isOngoing: true },
    ];
    const pred2 = computeCyclePrediction({
      cycles: twoDistinctWithDup,
      user: {},
      currentDate: now,
    });
    assert.strictEqual(pred2.available, true);
    assert.strictEqual(pred2.confidence, 'low');
    assert.strictEqual(pred2.historyStats.analyzedIntervals, 1);
    assert.strictEqual(pred2.estimatedCycleLength, 28);
    console.log('✔ TC-12: Duplicate cycle start dates passed.');
  }

  // 13. Invalid, future, or missing dates ignored cleanly + analyzeCycleIntelligence mock integration
  {
    const messyCycles = [
      null,
      {},
      { startDate: 'not-a-date' },
      { startDate: new Date(now.getTime() + 5 * MS_PER_DAY) }, // future ignored
      { startDate: daysAgo(68), isOngoing: false },
      { startDate: daysAgo(40), isOngoing: false }, // 28
      { startDate: daysAgo(12), isOngoing: true },  // 28
    ];
    const messyLogs = [
      null,
      { date: 'invalid-date', flow: 'heavy' },
      { date: new Date(now.getTime() + 2 * MS_PER_DAY), flow: 'heavy' },
    ];

    const res = await analyzeCycleIntelligence({
      userId: 'user_test',
      currentDate: now,
      mockData: { user: {}, cycles: messyCycles, logs: messyLogs },
    });
    assert.strictEqual(res.prediction.available, true);
    assert.strictEqual(res.prediction.confidence, 'moderate');
    assert.strictEqual(res.prediction.estimatedCycleLength, 28);
    assert.strictEqual(res.anomalies.length, 0);
    assert.strictEqual(res.disclaimer, ANOMALY_DISCLAIMER);
    console.log('✔ TC-13: Invalid/missing/future dates & analyzeCycleIntelligence passed.');
  }

  console.log('\nAll 13 CW-17 prediction & anomaly detection tests passed successfully!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
