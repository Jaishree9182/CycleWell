/**
 * Smart Reminders Service Unit Tests (CW-13)
 */

const assert = require('assert');
const {
  getReminders,
  updateReminderPreferences,
  validatePreferenceUpdates,
} = require('./reminder.service');

const MS_PER_DAY = 86400000;

async function runTests() {
  console.log('Running Smart Reminders Service Unit Tests...\n');
  const now = new Date(Date.UTC(2026, 10, 30)); // 2026-11-30
  const daysAgo = (days) => new Date(now.getTime() - days * MS_PER_DAY);

  // 1. Two or more valid cycle starts -> historical average calculation
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: {},
        cycles: [
          { startDate: daysAgo(58) },
          { startDate: daysAgo(28) }, // interval 30 days -> next estimated: +2 days
        ],
        logs: [],
      },
    });
    assert.strictEqual(res.periodEstimate.available, true);
    assert.strictEqual(res.periodEstimate.isEstimated, true);
    assert.strictEqual(res.periodEstimate.daysUntil, 2);
    assert.ok(res.reminders.some((r) => r.type === 'period_estimate'));
    assert.ok(res.reminders.some((r) => r.type === 'daily_log'));
    console.log('✔ TC-1: Two or more valid cycle starts & historical average passed.');
  }

  // 2. One cycle only -> unavailable estimate (no 28-day fallback)
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: { cycleSettings: { averageCycleLength: 28 } },
        cycles: [{ startDate: daysAgo(26), isOngoing: true }],
        logs: [],
      },
    });
    assert.strictEqual(res.periodEstimate.available, false);
    assert.strictEqual(res.periodEstimate.estimatedDate, null);
    assert.ok(!res.reminders.some((r) => r.type === 'period_estimate'));
    console.log('✔ TC-2: One cycle only returns unavailable estimate passed.');
  }

  // 3. Duplicate cycle dates -> deduplicated, insufficient distinct starts
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: {},
        cycles: [{ startDate: daysAgo(26) }, { startDate: daysAgo(26) }],
        logs: [],
      },
    });
    assert.strictEqual(res.periodEstimate.available, false);
    console.log('✔ TC-3: Duplicate cycle dates handled safely passed.');
  }

  // 4. Invalid cycle dates & out-of-range intervals
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: null,
        cycles: [null, { startDate: 'invalid' }, { startDate: daysAgo(5) }, { startDate: daysAgo(1) }],
        logs: [],
      },
    });
    assert.strictEqual(res.periodEstimate.available, false);
    console.log('✔ TC-4: Invalid cycle dates & out-of-range intervals passed.');
  }

  // 5. Irregular-cycle and PCOS safeguards
  {
    for (const condition of ['IRREGULAR_CYCLES', 'PCOS']) {
      const res = await getReminders({
        userId: 'user_1',
        currentDate: now,
        mockData: {
          user: {
            healthPreferences: { preferenceStatus: 'SELECTED', conditions: [condition] },
          },
          cycles: [{ startDate: daysAgo(56) }, { startDate: daysAgo(26) }],
          logs: [],
        },
      });
      assert.strictEqual(res.periodEstimate.available, false);
      assert.ok(!res.reminders.some((r) => r.type === 'period_estimate'));
    }
    console.log('✔ TC-5: Irregular-cycle and PCOS safeguards passed.');
  }

  // 6. Extended cycle -> unavailable estimate
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: {},
        cycles: [{ startDate: daysAgo(70) }, { startDate: daysAgo(40) }], // avg 30, daysUntil -10
        logs: [],
      },
    });
    assert.strictEqual(res.periodEstimate.available, false);
    console.log('✔ TC-6: Extended cycle passed.');
  }

  // 7. Daily reminder disabled & period reminder disabled
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: {},
        cycles: [{ startDate: daysAgo(58) }, { startDate: daysAgo(28) }],
        logs: [],
        preferences: {
          periodReminderEnabled: false,
          dailyLogReminderEnabled: false,
        },
      },
    });
    assert.strictEqual(res.reminders.length, 0);
    console.log('✔ TC-7: Disabled period & daily reminders passed.');
  }

  // 8. Duplicate reminder prevention & dismissed reminder persistence
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: {},
        cycles: [{ startDate: daysAgo(58) }, { startDate: daysAgo(28) }],
        logs: [],
        existingReminders: [
          {
            userId: 'user_1',
            type: 'period_estimate',
            dedupeKey: 'period_estimate:2026-12-02',
            status: 'dismissed',
          },
          {
            userId: 'user_1',
            type: 'daily_log',
            dedupeKey: 'daily_log:2026-11-30',
            status: 'active',
          },
        ],
      },
    });
    assert.strictEqual(res.reminders.length, 1);
    assert.strictEqual(res.reminders[0].type, 'daily_log');
    console.log('✔ TC-8: Duplicate prevention & dismissed persistence passed.');
  }

  // 9. Daily log already recorded -> daily reminder not shown as active
  {
    const res = await getReminders({
      userId: 'user_1',
      currentDate: now,
      mockData: {
        user: {},
        cycles: [],
        logs: [{ date: '2026-11-30T00:00:00.000Z' }],
        existingReminders: [
          {
            userId: 'user_1',
            type: 'daily_log',
            dedupeKey: 'daily_log:2026-11-30',
            status: 'active',
          },
        ],
      },
    });
    assert.strictEqual(res.reminders.length, 0);
    console.log('✔ TC-9: Daily log already recorded hides daily reminder passed.');
  }

  // 10. User data isolation & ISO date boundary
  {
    const res = await getReminders({
      userId: 'user_A',
      currentDate: '2026-11-30T23:59:59.000Z',
      mockData: {
        user: {},
        cycles: [
          { startDate: '2026-10-03T00:00:00.000Z' },
          { startDate: '2026-11-02T00:00:00.000Z' },
        ],
        logs: [],
      },
    });
    assert.ok(res.reminders.every((r) => r.userId === 'user_A'));
    assert.strictEqual(res.periodEstimate.estimatedDate, '2026-12-02');
    console.log('✔ TC-10: User isolation & ISO date boundary passed.');
  }

  // 11. Invalid preference values rejected
  {
    assert.throws(
      () => validatePreferenceUpdates({ periodReminderDaysBefore: 10 }),
      /between 1 and 7/
    );
    assert.throws(
      () => validatePreferenceUpdates({ dailyLogReminderTime: '25:99' }),
      /HH:MM/
    );
    assert.throws(
      () => validatePreferenceUpdates({ periodReminderEnabled: 'yes' }),
      /boolean/
    );
    const updated = await updateReminderPreferences({
      userId: 'user_1',
      updates: { periodReminderEnabled: false, periodReminderDaysBefore: 3 },
      mockPreferences: {},
    });
    assert.strictEqual(updated.periodReminderEnabled, false);
    assert.strictEqual(updated.periodReminderDaysBefore, 3);
    console.log('✔ TC-11: Invalid preference values rejected & valid updates applied passed.');
  }

  console.log('\nAll 11 Smart Reminders Service Unit Tests passed!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
