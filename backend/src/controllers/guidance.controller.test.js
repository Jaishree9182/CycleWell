/**
 * Lifestyle Guidance Controller Unit Tests (CW-10B)
 */

const assert = require('assert');
const path = require('path');

const createMockRes = () => {
  const res = {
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
  };
  return res;
};

async function runTests() {
  console.log('Running Lifestyle Guidance Controller Unit Tests...\n');

  const servicePath = require.resolve('../services/guidance.service');
  const controllerPath = require.resolve('./guidance.controller');

  let capturedArgs = null;
  let shouldThrow = false;

  const mockGuidance = {
    mode: 'general_guidance',
    phase: {
      key: 'general_wellness',
      label: 'Cycle-Day Agnostic Guidance',
      cycleDay: null,
      isEstimated: false,
      confidenceNote: 'General wellness note',
    },
    focusAreas: {
      nutrition: 'Nutrition tip',
      movement: 'Movement tip',
      sleepRecovery: 'Sleep tip',
      stress: 'Stress tip',
    },
    symptomSuggestions: [],
    disclaimer: 'Educational disclaimer',
  };

  require.cache[servicePath] = {
    id: servicePath,
    filename: servicePath,
    loaded: true,
    exports: {
      generateLifestyleGuidance: async (args) => {
        capturedArgs = args;
        if (shouldThrow) {
          throw new Error('Sensitive database connection error: ECONNREFUSED');
        }
        return mockGuidance;
      },
    },
  };

  delete require.cache[controllerPath];
  const { getGuidance } = require('./guidance.controller');

  // 1. Authenticated request returns 200 with guidance
  {
    capturedArgs = null;
    shouldThrow = false;
    const req = { user: { _id: 'user_123' }, query: {}, body: {} };
    const res = createMockRes();

    await getGuidance(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.status, 'success');
    assert.deepStrictEqual(res.body.data, mockGuidance);
    console.log('✔ TC-1: Authenticated request returns 200 with guidance.');
  }

  // 2. Unauthenticated request (missing req.user) is rejected with 401
  {
    capturedArgs = null;
    const req = { user: null, query: {}, body: {} };
    const res = createMockRes();

    await getGuidance(req, res);

    assert.strictEqual(res.statusCode, 401);
    assert.strictEqual(res.body.status, 'error');
    assert.strictEqual(capturedArgs, null);
    console.log('✔ TC-2: Unauthenticated request is rejected with 401.');
  }

  // 3. User ID comes from req.user._id
  {
    capturedArgs = null;
    const req = { user: { _id: 'auth_user_456' }, query: {}, body: {} };
    const res = createMockRes();

    await getGuidance(req, res);

    assert.deepStrictEqual(capturedArgs, { userId: 'auth_user_456' });
    console.log('✔ TC-3: User ID comes from req.user._id.');
  }

  // 4. Query/body userId cannot override authenticated user
  {
    capturedArgs = null;
    const req = {
      user: { _id: 'auth_user_789' },
      query: { userId: 'attacker_query_id' },
      body: { userId: 'attacker_body_id' },
    };
    const res = createMockRes();

    await getGuidance(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.deepStrictEqual(capturedArgs, { userId: 'auth_user_789' });
    console.log('✔ TC-4: Query/body userId cannot override authenticated user.');
  }

  // 5. Guidance service failure returns 500 without leaking internal details
  {
    shouldThrow = true;
    const req = { user: { _id: 'user_123' }, query: {}, body: {} };
    const res = createMockRes();

    await getGuidance(req, res);

    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.status, 'error');
    assert.ok(!res.body.message.includes('ECONNREFUSED'), 'Must not leak internal error details');
    assert.ok(!res.body.stack, 'Must not expose stack trace');
    console.log('✔ TC-5: Service failure returns safe 500 error response.');
  }

  console.log('\nAll 5 Lifestyle Guidance Controller Unit Tests passed!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
