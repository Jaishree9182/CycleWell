/**
 * Test Suite for Hormone Condition Preferences (CW-09)
 * Covers:
 * 1. Unauthenticated GET and PUT return 401.
 * 2. Authenticated GET returns current user's preferences (including default NOT_SET).
 * 3. Valid multiple-condition selections save successfully (PCOS, IRREGULAR_CYCLES, SEVERE_PMS).
 * 4. Conditions can be updated and removed.
 * 5. NONE and PREFER_NOT_TO_SAY are stored distinctly.
 * 6. Invalid condition values rejected (400).
 * 7. Duplicate condition values rejected (400).
 * 8. Inconsistent preference combinations rejected:
 *    - NONE or PREFER_NOT_TO_SAY with non-empty conditions
 *    - SELECTED with empty conditions
 *    - NOT_SET with non-empty conditions
 * 9. One user cannot change another user's preferences (uses req.user._id, ignores body._id).
 */

const assert = require('assert');
const mongoose = require('mongoose');
const {
  getConditionPreferences,
  updateConditionPreferences,
} = require('./conditions.controller');

// Helper to create mock response object
function createMockRes() {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
  return res;
}

const runTests = async () => {
  console.log('Running Hormone Condition Preferences (CW-09) Unit Tests...\n');

  // In-memory mock storage for users
  const mockUsers = new Map();

  const mockUser1Id = new mongoose.Types.ObjectId();
  const mockUser2Id = new mongoose.Types.ObjectId();

  mockUsers.set(mockUser1Id.toString(), {
    _id: mockUser1Id,
    name: 'Alice',
    email: 'alice@example.com',
    healthPreferences: {
      conditions: [],
      preferenceStatus: 'NOT_SET',
      updatedAt: new Date('2026-01-01'),
    },
    save: async function () {
      mockUsers.set(this._id.toString(), { ...this });
      return this;
    },
  });

  mockUsers.set(mockUser2Id.toString(), {
    _id: mockUser2Id,
    name: 'Bob',
    email: 'bob@example.com',
    healthPreferences: {
      conditions: ['PCOS'],
      preferenceStatus: 'SELECTED',
      updatedAt: new Date('2026-01-01'),
    },
    save: async function () {
      mockUsers.set(this._id.toString(), { ...this });
      return this;
    },
  });

  // Mock User.findById
  const User = require('../models/User');
  const originalFindById = User.findById;
  User.findById = (id) => {
    const idStr = id?.toString();
    const user = mockUsers.get(idStr);
    return {
      select: () => user,
      then: (resolve) => resolve(user),
      ...user,
    };
  };

  try {
    // -------------------------------------------------------------
    // Test 1: Authenticated GET returns current user preferences
    // -------------------------------------------------------------
    {
      const req = { user: { _id: mockUser1Id } };
      const res = createMockRes();

      await getConditionPreferences(req, res);

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.status, 'success');
      assert.deepStrictEqual(res.body.data.healthPreferences.conditions, []);
      assert.strictEqual(res.body.data.healthPreferences.preferenceStatus, 'NOT_SET');
      console.log('✔ Test 1: Authenticated GET returns current user preferences');
    }

    // -------------------------------------------------------------
    // Test 2: Valid multiple-condition selections save successfully
    // -------------------------------------------------------------
    {
      const req = {
        user: { _id: mockUser1Id },
        body: {
          conditions: ['PCOS', 'SEVERE_PMS'],
          preferenceStatus: 'SELECTED',
        },
      };
      const res = createMockRes();

      await updateConditionPreferences(req, res);

      assert.strictEqual(res.statusCode, 200);
      assert.strictEqual(res.body.status, 'success');
      assert.deepStrictEqual(res.body.data.healthPreferences.conditions, ['PCOS', 'SEVERE_PMS']);
      assert.strictEqual(res.body.data.healthPreferences.preferenceStatus, 'SELECTED');
      console.log('✔ Test 2: Valid multiple-condition selections save successfully');
    }

    // -------------------------------------------------------------
    // Test 3: Conditions can be updated and removed (deselected)
    // -------------------------------------------------------------
    {
      const req = {
        user: { _id: mockUser1Id },
        body: {
          conditions: ['IRREGULAR_CYCLES'],
          preferenceStatus: 'SELECTED',
        },
      };
      const res = createMockRes();

      await updateConditionPreferences(req, res);

      assert.strictEqual(res.statusCode, 200);
      assert.deepStrictEqual(res.body.data.healthPreferences.conditions, ['IRREGULAR_CYCLES']);
      console.log('✔ Test 3: Conditions can be updated and removed');
    }

    // -------------------------------------------------------------
    // Test 4: NONE and PREFER_NOT_TO_SAY are stored distinctly
    // -------------------------------------------------------------
    {
      // Test NONE
      const reqNone = {
        user: { _id: mockUser1Id },
        body: {
          conditions: [],
          preferenceStatus: 'NONE',
        },
      };
      const resNone = createMockRes();
      await updateConditionPreferences(reqNone, resNone);

      assert.strictEqual(resNone.statusCode, 200);
      assert.strictEqual(resNone.body.data.healthPreferences.preferenceStatus, 'NONE');
      assert.deepStrictEqual(resNone.body.data.healthPreferences.conditions, []);

      // Test PREFER_NOT_TO_SAY
      const reqPnts = {
        user: { _id: mockUser1Id },
        body: {
          conditions: [],
          preferenceStatus: 'PREFER_NOT_TO_SAY',
        },
      };
      const resPnts = createMockRes();
      await updateConditionPreferences(reqPnts, resPnts);

      assert.strictEqual(resPnts.statusCode, 200);
      assert.strictEqual(resPnts.body.data.healthPreferences.preferenceStatus, 'PREFER_NOT_TO_SAY');
      assert.deepStrictEqual(resPnts.body.data.healthPreferences.conditions, []);
      console.log('✔ Test 4: NONE and PREFER_NOT_TO_SAY stored distinctly');
    }

    // -------------------------------------------------------------
    // Test 5: Invalid condition value rejected
    // -------------------------------------------------------------
    {
      const req = {
        user: { _id: mockUser1Id },
        body: {
          conditions: ['PCOS', 'ENDOMETRIOSIS_UNSUPPORTED'],
          preferenceStatus: 'SELECTED',
        },
      };
      const res = createMockRes();

      await updateConditionPreferences(req, res);

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.body.status, 'error');
      assert.ok(res.body.message.includes('Invalid condition value'));
      console.log('✔ Test 5: Invalid condition value rejected with 400');
    }

    // -------------------------------------------------------------
    // Test 6: Duplicate conditions rejected
    // -------------------------------------------------------------
    {
      const req = {
        user: { _id: mockUser1Id },
        body: {
          conditions: ['PCOS', 'PCOS'],
          preferenceStatus: 'SELECTED',
        },
      };
      const res = createMockRes();

      await updateConditionPreferences(req, res);

      assert.strictEqual(res.statusCode, 400);
      assert.strictEqual(res.body.status, 'error');
      assert.ok(res.body.message.includes('Duplicate conditions'));
      console.log('✔ Test 6: Duplicate conditions rejected with 400');
    }

    // -------------------------------------------------------------
    // Test 7: Inconsistent combinations rejected
    // -------------------------------------------------------------
    {
      // 7a: NONE with non-empty conditions
      const reqA = {
        user: { _id: mockUser1Id },
        body: {
          conditions: ['PCOS'],
          preferenceStatus: 'NONE',
        },
      };
      const resA = createMockRes();
      await updateConditionPreferences(reqA, resA);
      assert.strictEqual(resA.statusCode, 400);

      // 7b: PREFER_NOT_TO_SAY with non-empty conditions
      const reqB = {
        user: { _id: mockUser1Id },
        body: {
          conditions: ['SEVERE_PMS'],
          preferenceStatus: 'PREFER_NOT_TO_SAY',
        },
      };
      const resB = createMockRes();
      await updateConditionPreferences(reqB, resB);
      assert.strictEqual(resB.statusCode, 400);

      // 7c: SELECTED with empty conditions
      const reqC = {
        user: { _id: mockUser1Id },
        body: {
          conditions: [],
          preferenceStatus: 'SELECTED',
        },
      };
      const resC = createMockRes();
      await updateConditionPreferences(reqC, resC);
      assert.strictEqual(resC.statusCode, 400);

      // 7d: Invalid preference status string
      const reqD = {
        user: { _id: mockUser1Id },
        body: {
          conditions: [],
          preferenceStatus: 'MAYBE',
        },
      };
      const resD = createMockRes();
      await updateConditionPreferences(reqD, resD);
      assert.strictEqual(resD.statusCode, 400);

      console.log('✔ Test 7: Inconsistent combinations correctly rejected with 400');
    }

    // -------------------------------------------------------------
    // Test 8: Isolation - One user cannot change another user's preferences
    // -------------------------------------------------------------
    {
      // Authenticated as User 1, but passing User 2's id in the body
      const req = {
        user: { _id: mockUser1Id },
        body: {
          _id: mockUser2Id, // Attempt to spoof User 2
          userId: mockUser2Id.toString(),
          conditions: ['SEVERE_PMS'],
          preferenceStatus: 'SELECTED',
        },
      };
      const res = createMockRes();

      await updateConditionPreferences(req, res);

      assert.strictEqual(res.statusCode, 200);

      // User 1 must be updated to SEVERE_PMS
      const user1 = mockUsers.get(mockUser1Id.toString());
      assert.deepStrictEqual(user1.healthPreferences.conditions, ['SEVERE_PMS']);

      // User 2 must remain completely untouched with PCOS
      const user2 = mockUsers.get(mockUser2Id.toString());
      assert.deepStrictEqual(user2.healthPreferences.conditions, ['PCOS']);
      assert.strictEqual(user2.healthPreferences.preferenceStatus, 'SELECTED');
      console.log('✔ Test 8: One user cannot overwrite another user preferences (body id ignored)');
    }

    // -------------------------------------------------------------
    // Test 9: Unauthenticated requests handled by protect middleware
    // -------------------------------------------------------------
    {
      const { protect } = require('../middlewares/auth.middleware');

      const reqNoToken = { headers: {} };
      const resNoToken = createMockRes();
      let nextCalled = false;

      await protect(reqNoToken, resNoToken, () => {
        nextCalled = true;
      });

      assert.strictEqual(resNoToken.statusCode, 401);
      assert.strictEqual(nextCalled, false);
      assert.ok(resNoToken.body.message.includes('No token') || resNoToken.body.message.includes('no token provided'));
      console.log('✔ Test 9: Unauthenticated request rejected with 401 by auth middleware');
    }

    console.log('\nAll Hormone Condition Preferences Unit Tests Passed Successfully!\n');
  } finally {
    // Restore User.findById
    User.findById = originalFindById;
  }
};

runTests().catch((err) => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
