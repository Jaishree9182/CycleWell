/**
 * Cycle Prediction & Insights Controller Unit Tests (CW-17 – Phase 2)
 */

const assert = require('assert');

const MS_PER_DAY = 86400000;

const createMockRes = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

const createChainQuery = (resolver) => {
  const chain = {
    select() {
      return chain;
    },
    sort() {
      return chain;
    },
    limit() {
      return chain;
    },
    lean() {
      return Promise.resolve().then(resolver);
    },
  };
  return chain;
};

async function runTests() {
  console.log('Running CW-17 Prediction Controller Unit Tests...\n');

  const userModelPath = require.resolve('../models/User');
  const cycleModelPath = require.resolve('../models/Cycle');
  const dailyLogModelPath = require.resolve('../models/DailyLog');
  const controllerPath = require.resolve('./prediction.controller');

  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const daysAgo = (days) => new Date(todayUtc.getTime() - days * MS_PER_DAY);

  const mockState = {
    userDoc: {},
    cycleDocs: [],
    logDocs: [],
    shouldThrowDbError: false,
    capturedUserIdCalls: [],
  };

  require.cache[userModelPath] = {
    id: userModelPath,
    filename: userModelPath,
    loaded: true,
    exports: {
      findById: (id) => {
        mockState.capturedUserIdCalls.push({ model: 'User', userId: id });
        return createChainQuery(() => {
          if (mockState.shouldThrowDbError) {
            throw new Error('MongoServerError: ECONNREFUSED internal cluster uri');
          }
          return mockState.userDoc;
        });
      },
    },
  };

  require.cache[cycleModelPath] = {
    id: cycleModelPath,
    filename: cycleModelPath,
    loaded: true,
    exports: {
      find: (filter) => {
        mockState.capturedUserIdCalls.push({ model: 'Cycle', userId: filter?.userId });
        return createChainQuery(() => {
          if (mockState.shouldThrowDbError) {
            throw new Error('MongoServerError: cycle query timeout');
          }
          return mockState.cycleDocs;
        });
      },
    },
  };

  require.cache[dailyLogModelPath] = {
    id: dailyLogModelPath,
    filename: dailyLogModelPath,
    loaded: true,
    exports: {
      find: (filter) => {
        mockState.capturedUserIdCalls.push({ model: 'DailyLog', userId: filter?.userId });
        return createChainQuery(() => {
          if (mockState.shouldThrowDbError) {
            throw new Error('MongoServerError: dailylog query failed');
          }
          return mockState.logDocs;
        });
      },
    },
  };

  delete require.cache[controllerPath];
  const { getCycleInsights } = require('./prediction.controller');

  const resetState = () => {
    mockState.userDoc = {
      cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
      healthPreferences: { preferenceStatus: 'NONE', conditions: [] },
    };
    mockState.cycleDocs = [];
    mockState.logDocs = [];
    mockState.shouldThrowDbError = false;
    mockState.capturedUserIdCalls = [];
  };

  // 1. Successful authenticated request with regular history & active ongoing cycle
  {
    resetState();
    mockState.userDoc = {
      name: 'ShouldNotLeak',
      email: 'private@example.com',
      cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
      healthPreferences: { preferenceStatus: 'NONE', conditions: [] },
    };
    mockState.cycleDocs = [
      { startDate: daysAgo(12), periodLength: 5, isOngoing: true },
      { startDate: daysAgo(40), periodLength: 5, isOngoing: false },
      { startDate: daysAgo(69), periodLength: 5, isOngoing: false },
      { startDate: daysAgo(97), periodLength: 5, isOngoing: false },
    ];

    const req = { user: { _id: 'auth_user_1' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.prediction.available, true);
    assert.strictEqual(res.body.prediction.confidence, 'high');
    assert.ok(Array.isArray(res.body.anomalies));
    assert.strictEqual(res.body.summaryStats.totalRecordedCycles, 4);
    assert.strictEqual(res.body.summaryStats.hasActiveCycle, true);
    assert.strictEqual(typeof res.body.disclaimer, 'string');
    assert.strictEqual(JSON.stringify(res.body).includes('private@example.com'), false);
    assert.strictEqual(JSON.stringify(res.body).includes('ShouldNotLeak'), false);
    console.log('✔ TC-1: Successful authenticated request passed.');
  }

  // 2. No cycle history -> graceful paused response
  {
    resetState();
    const req = { user: { _id: 'auth_user_2' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.prediction.available, false);
    assert.strictEqual(res.body.prediction.confidence, 'paused');
    assert.strictEqual(res.body.prediction.reason, 'insufficient_history');
    assert.strictEqual(res.body.summaryStats.totalRecordedCycles, 0);
    assert.strictEqual(res.body.summaryStats.hasActiveCycle, false);
    assert.deepStrictEqual(res.body.anomalies, []);
    console.log('✔ TC-2: No cycle history handled gracefully passed.');
  }

  // 3. Insufficient history (1 cycle only) -> paused response
  {
    resetState();
    mockState.cycleDocs = [{ startDate: daysAgo(8), isOngoing: true }];

    const req = { user: { _id: 'auth_user_3' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.prediction.available, false);
    assert.strictEqual(res.body.prediction.confidence, 'paused');
    assert.strictEqual(res.body.summaryStats.totalRecordedCycles, 1);
    assert.strictEqual(res.body.summaryStats.analyzedIntervals, 0);
    console.log('✔ TC-3: Insufficient history passed.');
  }

  // 4. PCOS preference -> predictions paused
  {
    resetState();
    mockState.userDoc = {
      cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
      healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['PCOS'] },
    };
    mockState.cycleDocs = [
      { startDate: daysAgo(14), isOngoing: true },
      { startDate: daysAgo(44), isOngoing: false },
      { startDate: daysAgo(74), isOngoing: false },
    ];

    const req = { user: { _id: 'auth_user_4' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.prediction.available, false);
    assert.strictEqual(res.body.prediction.confidence, 'paused');
    assert.strictEqual(res.body.prediction.reason, 'irregular_or_pcos_preference');
    console.log('✔ TC-4: PCOS preference safeguard passed.');
  }

  // 5. Irregular cycle preference -> predictions paused
  {
    resetState();
    mockState.userDoc = {
      cycleSettings: { averageCycleLength: 28, averagePeriodLength: 5 },
      healthPreferences: { preferenceStatus: 'SELECTED', conditions: ['IRREGULAR_CYCLES'] },
    };
    mockState.cycleDocs = [
      { startDate: daysAgo(14), isOngoing: true },
      { startDate: daysAgo(42), isOngoing: false },
      { startDate: daysAgo(70), isOngoing: false },
    ];

    const req = { user: { _id: 'auth_user_5' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.prediction.available, false);
    assert.strictEqual(res.body.prediction.confidence, 'paused');
    assert.strictEqual(res.body.prediction.reason, 'irregular_or_pcos_preference');
    console.log('✔ TC-5: Irregular cycle preference safeguard passed.');
  }

  // 6. DailyLog retrieval triggers anomaly detection & tracks log count
  {
    resetState();
    mockState.cycleDocs = [{ startDate: daysAgo(6), isOngoing: true }];
    mockState.logDocs = [
      { date: daysAgo(5), flow: 'heavy' },
      { date: daysAgo(4), flow: 'heavy' },
      { date: daysAgo(3), flow: 'heavy' },
    ];

    const req = { user: { _id: 'auth_user_6' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.summaryStats.recentLogCount, 3);
    assert.ok(res.body.anomalies.some((a) => a.code === 'CONSECUTIVE_HEAVY_FLOW'));
    console.log('✔ TC-6: DailyLog retrieval and anomaly detection passed.');
  }

  // 7. Database error handling returns safe 500 without leaking raw errors
  {
    resetState();
    mockState.shouldThrowDbError = true;

    const req = { user: { _id: 'auth_user_7' }, query: {}, body: {} };
    const res = createMockRes();
    await getCycleInsights(req, res);

    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.success, false);
    assert.strictEqual(res.body.status, 'error');
    assert.strictEqual(res.body.message.includes('ECONNREFUSED'), false);
    assert.strictEqual(res.body.message.includes('cluster uri'), false);
    assert.ok(!res.body.stack);
    console.log('✔ TC-7: Database error handling returns safe 500 passed.');
  }

  // 8. User data isolation: missing req.user -> 401; spoofed query/body userId ignored
  {
    resetState();
    const unauthRes = createMockRes();
    await getCycleInsights({ user: null, query: { userId: 'attacker' }, body: {} }, unauthRes);
    assert.strictEqual(unauthRes.statusCode, 401);
    assert.strictEqual(unauthRes.body.success, false);
    assert.strictEqual(mockState.capturedUserIdCalls.length, 0);

    resetState();
    const spoofReq = {
      user: { _id: 'real_auth_user_id' },
      query: { userId: 'attacker_query_id' },
      body: { userId: 'attacker_body_id' },
    };
    const spoofRes = createMockRes();
    await getCycleInsights(spoofReq, spoofRes);

    assert.strictEqual(spoofRes.statusCode, 200);
    assert.strictEqual(mockState.capturedUserIdCalls.length, 3);
    assert.ok(
      mockState.capturedUserIdCalls.every((c) => c.userId === 'real_auth_user_id'),
      'All DB queries must scope strictly to req.user._id'
    );
    console.log('✔ TC-8: User data isolation passed.');
  }

  console.log('\nAll 8 CW-17 Prediction Controller Unit Tests passed successfully!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
