/**
 * Doctor Reports Controller Unit Tests (CW-15)
 */

const assert = require('assert');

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

async function runTests() {
  console.log('Running Doctor Reports Controller Unit Tests...\n');

  const servicePath = require.resolve('../services/report.service');
  const controllerPath = require.resolve('./report.controller');
  const originalServiceCache = require.cache[servicePath];

  let capturedArgs = null;
  let shouldThrowUnexpected = false;

  require.cache[servicePath] = {
    id: servicePath,
    filename: servicePath,
    loaded: true,
    exports: {
      generateDoctorReport: async (args) => {
        capturedArgs = args;
        if (shouldThrowUnexpected) {
          throw new Error('Unexpected database failure');
        }
        if (!args.startDate || !args.endDate) {
          const err = new Error('Both startDate and endDate query parameters are required (YYYY-MM-DD).');
          err.statusCode = 400;
          throw err;
        }
        return { metadata: { startDate: args.startDate, endDate: args.endDate } };
      },
    },
  };

  delete require.cache[controllerPath];
  const { getDoctorReport } = require('./report.controller');

  try {
    // 1. Unauthenticated request rejected
    {
      const req = { user: null, query: { startDate: '2026-11-01', endDate: '2026-11-10' } };
      const res = createMockRes();
      await getDoctorReport(req, res);
      assert.strictEqual(res.statusCode, 401);
      console.log('✔ TC-1: Unauthenticated request rejected with 401.');
    }

    // 2. Missing date params returns 400
    {
      const req = { user: { _id: 'user_A' }, query: {} };
      const res = createMockRes();
      await getDoctorReport(req, res);
      assert.strictEqual(res.statusCode, 400);
      console.log('✔ TC-2: Missing date params returns 400.');
    }

    // 3. User data isolation (uses req.user._id, ignores query.userId)
    {
      capturedArgs = null;
      const req = {
        user: { _id: 'user_A' },
        query: { startDate: '2026-11-01', endDate: '2026-11-10', userId: 'attacker' },
      };
      const res = createMockRes();
      await getDoctorReport(req, res);
      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(capturedArgs.userId, 'user_A');
      console.log('✔ TC-3: Authenticated userId isolation passed.');
    }

    // 4. Unexpected service error returns HTTP 500
    {
      shouldThrowUnexpected = true;
      const req = {
        user: { _id: 'user_A' },
        query: { startDate: '2026-11-01', endDate: '2026-11-10' },
      };
      const res = createMockRes();
      await getDoctorReport(req, res);
      assert.strictEqual(res.statusCode, 500);
      assert.strictEqual(res.body.status, 'error');
      assert.ok(!res.body.message.includes('Unexpected database failure'));
      console.log('✔ TC-4: Unexpected service error returns safe 500.');
    }

    console.log('\nAll 4 Doctor Reports Controller Unit Tests passed!');
  } finally {
    if (originalServiceCache) {
      require.cache[servicePath] = originalServiceCache;
    } else {
      delete require.cache[servicePath];
    }
    delete require.cache[controllerPath];
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
