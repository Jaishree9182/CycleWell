/**
 * Doctor Report Service Unit Tests (CW-15)
 */

const assert = require('assert');
const {
  generateDoctorReport,
  validateDateRange,
  REPORT_DISCLAIMER,
} = require('./report.service');

async function runTests() {
  console.log('Running Doctor Report Service Unit Tests...\n');

  // 1. Valid report generation, cycle/period averages, ongoing cycles, symptom frequency, symptom-free vs missing
  {
    const res = await generateDoctorReport({
      userId: 'user_1',
      startDate: '2026-11-01',
      endDate: '2026-11-10',
      generatedAt: '2026-11-10T12:00:00.000Z',
      mockData: {
        cycles: [
          {
            startDate: '2026-11-01',
            periodEndDate: '2026-11-05',
            cycleLength: 28,
            periodLength: 5,
            isOngoing: false,
            notes: 'Regular start',
          },
          {
            startDate: '2026-11-08',
            periodEndDate: null,
            cycleLength: null,
            periodLength: null,
            isOngoing: true,
            notes: 'Ongoing cycle',
          },
        ],
        logs: [
          {
            date: '2026-11-01',
            flow: 'medium',
            symptoms: ['cramps', 'fatigue'],
            symptomFree: false,
            mood: 'tired',
            notes: 'Rested',
          },
          {
            date: '2026-11-02',
            flow: 'heavy',
            symptoms: ['cramps'],
            symptomFree: false,
            mood: 'calm',
            notes: null,
          },
          {
            date: '2026-11-03',
            flow: 'none',
            symptoms: [],
            symptomFree: true,
            mood: 'happy',
            notes: null,
          },
        ],
      },
    });

    assert.strictEqual(res.metadata.startDate, '2026-11-01');
    assert.strictEqual(res.metadata.endDate, '2026-11-10');
    assert.strictEqual(res.cycleSummary.totalCycles, 2);
    assert.strictEqual(res.cycleSummary.ongoingCount, 1);
    assert.strictEqual(res.cycleSummary.averageCycleLength, 28);
    assert.strictEqual(res.cycleSummary.averagePeriodLength, 5);
    assert.deepStrictEqual(res.symptomHistory.mostFrequentSymptoms, ['cramps']);
    assert.strictEqual(res.symptomHistory.symptomFrequencies[0].count, 2);
    assert.strictEqual(res.dataCompleteness.totalDaysInRange, 10);
    assert.strictEqual(res.dataCompleteness.loggedDaysCount, 3);
    assert.strictEqual(res.dataCompleteness.symptomFreeDaysCount, 1);
    assert.strictEqual(res.dataCompleteness.missingDaysCount, 7);
    assert.strictEqual(res.flowHistory.heavy.length, 1);
    assert.strictEqual(res.moodHistory.moodRecords.length, 3);
    assert.strictEqual(res.personalNotes.cycleNotes.length, 2);
    assert.strictEqual(res.personalNotes.dailyLogNotes.length, 1);
    assert.strictEqual(res.disclaimer, REPORT_DISCLAIMER);
    console.log('✔ TC-1: Valid report generation, averages, ongoing, frequencies, completeness passed.');
  }

  // 2. Invalid date formats
  {
    assert.throws(() => validateDateRange('2026/11/01', '2026-11-10'), /Invalid date/);
    assert.throws(() => validateDateRange('2026-02-30', '2026-03-05'), /Invalid date/);
    console.log('✔ TC-2: Invalid date formats rejected.');
  }

  // 3. Missing date parameters
  {
    assert.throws(() => validateDateRange('', '2026-11-10'), /required/);
    assert.throws(() => validateDateRange('2026-11-01', undefined), /required/);
    console.log('✔ TC-3: Missing date parameters rejected.');
  }

  // 4. Start date after end date
  {
    assert.throws(() => validateDateRange('2026-11-15', '2026-11-10'), /after endDate/);
    console.log('✔ TC-4: Start date after end date rejected.');
  }

  // 5. Empty report
  {
    const res = await generateDoctorReport({
      userId: 'user_1',
      startDate: '2026-11-01',
      endDate: '2026-11-05',
      mockData: { cycles: [], logs: [] },
    });
    assert.strictEqual(res.cycleSummary.totalCycles, 0);
    assert.strictEqual(res.cycleSummary.averageCycleLength, null);
    assert.strictEqual(res.cycleSummary.averagePeriodLength, null);
    assert.strictEqual(res.dataCompleteness.loggedDaysCount, 0);
    assert.strictEqual(res.dataCompleteness.missingDaysCount, 5);
    assert.strictEqual(res.dailyRecords.length, 0);
    console.log('✔ TC-5: Empty report handled safely.');
  }

  // 6. Date-range filtering (excludes out-of-range cycles and logs)
  {
    const res = await generateDoctorReport({
      userId: 'user_1',
      startDate: '2026-11-05',
      endDate: '2026-11-10',
      mockData: {
        cycles: [{ startDate: '2026-11-01' }, { startDate: '2026-11-06' }],
        logs: [{ date: '2026-11-02', symptoms: ['cramps'] }, { date: '2026-11-07', symptoms: ['bloating'] }],
      },
    });
    assert.strictEqual(res.cycleSummary.totalCycles, 1);
    assert.strictEqual(res.dailyRecords.length, 1);
    assert.strictEqual(res.dailyRecords[0].date, '2026-11-07');
    console.log('✔ TC-6: Date-range filtering passed.');
  }

  // 7. Cycle/period length range validation (zero, negative, out-of-range, valid boundaries)
  {
    const res = await generateDoctorReport({
      userId: 'user_1',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      mockData: {
        cycles: [
          { startDate: '2026-11-01', cycleLength: 0, periodLength: 0 },
          { startDate: '2026-11-05', cycleLength: -5, periodLength: -2 },
          { startDate: '2026-11-10', cycleLength: 9, periodLength: 21 },
          { startDate: '2026-11-15', cycleLength: 101, periodLength: 1 },
          { startDate: '2026-11-20', cycleLength: 10, periodLength: 20 },
          { startDate: '2026-11-25', cycleLength: 100, periodLength: 5 },
        ],
        logs: [],
      },
    });

    assert.strictEqual(res.cycleSummary.cycles[0].cycleLength, null);
    assert.strictEqual(res.cycleSummary.cycles[0].periodLength, null);
    assert.strictEqual(res.cycleSummary.cycles[1].cycleLength, null);
    assert.strictEqual(res.cycleSummary.cycles[1].periodLength, null);
    assert.strictEqual(res.cycleSummary.cycles[2].cycleLength, null);
    assert.strictEqual(res.cycleSummary.cycles[2].periodLength, null);
    assert.strictEqual(res.cycleSummary.cycles[3].cycleLength, null);
    assert.strictEqual(res.cycleSummary.cycles[3].periodLength, 1);
    assert.strictEqual(res.cycleSummary.cycles[4].cycleLength, 10);
    assert.strictEqual(res.cycleSummary.cycles[4].periodLength, 20);
    assert.strictEqual(res.cycleSummary.cycles[5].cycleLength, 100);
    assert.strictEqual(res.cycleSummary.cycles[5].periodLength, 5);
    assert.strictEqual(res.cycleSummary.averageCycleLength, 55); // (10 + 100) / 2
    assert.strictEqual(res.cycleSummary.averagePeriodLength, 8.7); // (1 + 20 + 5) / 3 = 8.666... -> 8.7
    console.log('✔ TC-7: Zero, negative, out-of-range, and valid boundary lengths passed.');
  }

  console.log('\nAll 7 Doctor Report Service Unit Tests passed!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
