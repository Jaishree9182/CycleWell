/**
 * Score API Integration Tests
 * Verifies CW-06D requirements:
 * 1. Unauthenticated requests are rejected (401).
 * 2. Authenticated requests return 200 with required structure.
 * 3. Score belongs exclusively to the authenticated user.
 * 4. Internal errors are handled safely with 500 without leaking stack traces.
 */

const assert = require('assert');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '../../.env') });

const app = require('../app');
const User = require('../models/User');
const Cycle = require('../models/Cycle');
const DailyLog = require('../models/DailyLog');
const { generateToken } = require('../controllers/auth.controller');

// Helper to make mock requests to express app
const makeRequest = (appInstance, method, url, headers = {}) => {
  return new Promise((resolve) => {
    // Create an http server on an ephemeral port
    const server = appInstance.listen(0, async () => {
      const port = server.address().port;
      try {
        const fetch = globalThis.fetch;
        const res = await fetch(`http://127.0.0.1:${port}${url}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
        });
        const data = await res.json().catch(() => null);
        server.close(() => {
          resolve({ status: res.status, data });
        });
      } catch (err) {
        server.close(() => {
          resolve({ status: 500, error: err });
        });
      }
    });
  });
};

const runTests = async () => {
  console.log('Running Score API Integration Tests...\n');

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is required');
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB.');

  const timestamp = Date.now();
  const userA = await User.create({
    name: 'User A',
    email: `usera_${timestamp}@example.com`,
    password: 'Password123!',
  });

  const userB = await User.create({
    name: 'User B',
    email: `userb_${timestamp}@example.com`,
    password: 'Password123!',
  });

  const tokenA = generateToken(userA._id);
  const tokenB = generateToken(userB._id);

  try {
    // -------------------------------------------------------------
    // Test 1: Unauthenticated request to /api/score returns 401
    // -------------------------------------------------------------
    {
      const res = await makeRequest(app, 'GET', '/api/score');
      assert.strictEqual(res.status, 401, 'Test 1: Unauthenticated request must return 401');
      assert.strictEqual(res.data.status, 'error');
      console.log('✔ Test 1: Unauthenticated request rejected with 401.');
    }

    // -------------------------------------------------------------
    // Test 2: Invalid bearer token returns 401
    // -------------------------------------------------------------
    {
      const res = await makeRequest(app, 'GET', '/api/score', {
        Authorization: 'Bearer invalid_token_123',
      });
      assert.strictEqual(res.status, 401, 'Test 2: Invalid token must return 401');
      console.log('✔ Test 2: Invalid token rejected with 401.');
    }

    // -------------------------------------------------------------
    // Test 3: Authenticated user receives valid structure
    // -------------------------------------------------------------
    {
      const res = await makeRequest(app, 'GET', '/api/score', {
        Authorization: `Bearer ${tokenA}`,
      });

      assert.strictEqual(res.status, 200, 'Test 3: Must return 200');
      assert.strictEqual(res.data.status, 'success');
      assert.strictEqual(typeof res.data.data.score, 'number');
      assert.strictEqual(typeof res.data.data.status, 'string');
      assert.strictEqual(typeof res.data.data.tier, 'string');
      assert.strictEqual(res.data.data.evaluatedDays, 30);
      assert(res.data.data.breakdown !== undefined);
      assert(res.data.data.breakdown.consistency !== undefined);
      assert(res.data.data.breakdown.cycleAwareness !== undefined);
      assert(res.data.data.breakdown.symptomAwareness !== undefined);
      assert(res.data.data.breakdown.emotionalAwareness !== undefined);
      assert(res.data.data.recommendation !== undefined);
      assert(typeof res.data.data.recommendation.text, 'string');
      console.log('✔ Test 3: Authenticated request returns correct contract structure.');
    }

    // -------------------------------------------------------------
    // Test 4: Score data isolation between users (User A vs User B)
    // Add cycle and logs to User A only
    // -------------------------------------------------------------
    {
      await Cycle.create({
        userId: userA._id,
        startDate: new Date('2026-11-10'),
        periodEndDate: new Date('2026-11-15'),
        periodLength: 5,
        isOngoing: true,
        notes: 'User A cycle',
      });

      await DailyLog.create({
        userId: userA._id,
        date: new Date('2026-11-20'),
        flow: 'none',
        symptoms: ['cramps'],
        symptomFree: false,
        mood: 'calm',
      });

      const resA = await makeRequest(app, 'GET', '/api/score', {
        Authorization: `Bearer ${tokenA}`,
      });

      const resB = await makeRequest(app, 'GET', '/api/score', {
        Authorization: `Bearer ${tokenB}`,
      });

      // User A has cycle and log
      assert.strictEqual(resA.data.data.breakdown.cycleAwareness.hasCycle, true);
      assert.strictEqual(resA.data.data.breakdown.consistency.daysLogged, 1);

      // User B has 0 cycles and 0 logs
      assert.strictEqual(resB.data.data.breakdown.cycleAwareness.hasCycle, false);
      assert.strictEqual(resB.data.data.breakdown.consistency.daysLogged, 0);
      assert.strictEqual(resB.data.data.recommendation.key, 'cycle_zero');

      console.log('✔ Test 4: Score data is completely isolated per authenticated user.');
    }

    // -------------------------------------------------------------
    // Test 5: Safe error handling without stack trace leak
    // -------------------------------------------------------------
    {
      const { getScore } = require('../controllers/score.controller');

      // Mock request with missing user._id to simulate internal failure
      let capturedStatus = 0;
      let capturedJson = null;

      const mockReq = { user: {} };
      const mockRes = {
        status(code) {
          capturedStatus = code;
          return mockRes;
        },
        json(data) {
          capturedJson = data;
          return mockRes;
        },
      };

      await getScore(mockReq, mockRes);

      assert.strictEqual(capturedStatus, 500, 'Test 5: Internal error returns 500');
      assert.strictEqual(capturedJson.status, 'error');
      assert.strictEqual(
        capturedJson.message,
        'Internal server error while calculating Body Literacy Score'
      );
      assert.strictEqual(capturedJson.stack, undefined, 'Test 5: Must never expose stack trace');
      console.log('✔ Test 5: Safe 500 error response without sensitive leakage.');
    }

    console.log('\nAll Score API Integration Tests Passed Successfully!\n');
  } finally {
    // Cleanup database
    await Cycle.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await DailyLog.deleteMany({ userId: { $in: [userA._id, userB._id] } });
    await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
    await mongoose.disconnect();
    console.log('Database cleanup completed.');
  }
};

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
