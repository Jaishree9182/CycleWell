/**
 * Smart Reminders Controller Unit Tests (CW-13)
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
  console.log('Running Smart Reminders Controller Unit Tests...\n');

  const servicePath = require.resolve('../services/reminder.service');
  const controllerPath = require.resolve('./reminder.controller');

  let dismissShould404 = false;

  require.cache[servicePath] = {
    id: servicePath,
    filename: servicePath,
    loaded: true,
    exports: {
      getReminders: async ({ userId }) => ({ userId, reminders: [] }),
      updateReminderPreferences: async ({ updates }) => updates,
      dismissReminder: async ({ reminderId }) => {
        if (dismissShould404) {
          const err = new Error('Reminder not found.');
          err.statusCode = 404;
          throw err;
        }
        return { _id: reminderId, status: 'dismissed' };
      },
    },
  };

  delete require.cache[controllerPath];
  const {
    getUserReminders,
    dismissUserReminder,
  } = require('./reminder.controller');

  // 1. Unauthenticated request rejected
  {
    const req = { user: null };
    const res = createMockRes();
    await getUserReminders(req, res);
    assert.strictEqual(res.statusCode, 401);
    console.log('✔ TC-1: Unauthenticated request rejected with 401.');
  }

  // 2. Malformed reminder ID returns 400
  {
    const req = { user: { _id: '507f1f77bcf86cd799439011' }, params: { id: 'not-an-objectid' } };
    const res = createMockRes();
    await dismissUserReminder(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.status, 'error');
    console.log('✔ TC-2: Malformed reminder ID returns 400.');
  }

  // 3. Valid ObjectId not found / not owned returns 404
  {
    dismissShould404 = true;
    const req = {
      user: { _id: '507f1f77bcf86cd799439011' },
      params: { id: '507f1f77bcf86cd799439012' },
    };
    const res = createMockRes();
    await dismissUserReminder(req, res);
    assert.strictEqual(res.statusCode, 404);
    console.log('✔ TC-3: Non-existent / unowned reminder ID returns 404.');
  }

  // 4. Valid ObjectId owned by user returns 200
  {
    dismissShould404 = false;
    const req = {
      user: { _id: '507f1f77bcf86cd799439011' },
      params: { id: '507f1f77bcf86cd799439012' },
    };
    const res = createMockRes();
    await dismissUserReminder(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.status, 'success');
    console.log('✔ TC-4: Valid owned reminder ID dismissed with 200.');
  }

  console.log('\nAll 4 Smart Reminders Controller Unit Tests passed!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
