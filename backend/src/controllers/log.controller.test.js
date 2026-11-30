/**
 * DailyLog symptomFree Validation and Integration Tests
 * Verifies CW-06C requirements:
 * 1. symptomFree true with empty symptoms succeeds (200/201).
 * 2. symptomFree true with non-empty symptoms returns HTTP 400.
 * 3. symptomFree false with symptoms succeeds.
 * 4. Omitted symptomFree defaults to false.
 * 5. Update handler enforces mutual exclusion.
 * 6. Preserves existing DailyLog CRUD behavior.
 */

const assert = require('assert');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const User = require('../models/User');
const DailyLog = require('../models/DailyLog');
const {
  upsertDailyLog,
  updateDailyLog,
  getDailyLogs,
  deleteDailyLog,
} = require('../controllers/log.controller');

// Helper to create mock Express req/res
const createMockReqRes = (body = {}, params = {}, query = {}, user = null) => {
  const req = {
    body,
    params,
    query,
    user,
  };

  let statusCode = 200;
  let responseData = null;

  const res = {
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      responseData = data;
      return res;
    },
    getStatusCode: () => statusCode,
    getData: () => responseData,
  };

  return { req, res };
};

const runTests = async () => {
  console.log('Running DailyLog symptomFree Integration & Unit Tests...\n');

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required');
  }

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB.');

  const testEmail = `test_symptomfree_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'Test SymptomFree User',
    email: testEmail,
    password: 'Password123!',
  });

  try {
    const todayStr = '2026-11-20';
    const tomorrowStr = '2026-11-21';
    const nextDayStr = '2026-11-22';
    const fourthDayStr = '2026-11-23';

    // -------------------------------------------------------------
    // Test 1: symptomFree: true with empty symptoms succeeds
    // -------------------------------------------------------------
    {
      const { req, res } = createMockReqRes(
        {
          date: todayStr,
          flow: 'none',
          symptoms: [],
          symptomFree: true,
          mood: 'calm',
          notes: 'Feeling great and symptom-free',
        },
        {},
        {},
        user
      );

      await upsertDailyLog(req, res);

      assert.strictEqual(res.getStatusCode(), 201, 'Test 1: Status must be 201 on insert');
      const data = res.getData();
      assert.strictEqual(data.status, 'success');
      assert.strictEqual(data.data.dailyLog.symptomFree, true, 'Test 1: symptomFree must be true');
      assert.deepStrictEqual(data.data.dailyLog.symptoms, [], 'Test 1: symptoms must be empty array');
      console.log('✔ Test 1: symptomFree: true with empty symptoms succeeds.');
    }

    // -------------------------------------------------------------
    // Test 2: symptomFree: true with non-empty symptoms returns HTTP 400
    // -------------------------------------------------------------
    {
      const { req, res } = createMockReqRes(
        {
          date: tomorrowStr,
          flow: 'none',
          symptoms: ['cramps', 'headache'],
          symptomFree: true,
          mood: 'tired',
        },
        {},
        {},
        user
      );

      await upsertDailyLog(req, res);

      assert.strictEqual(res.getStatusCode(), 400, 'Test 2: Status must be 400');
      const data = res.getData();
      assert.strictEqual(data.status, 'error');
      assert.strictEqual(
        data.message,
        'symptomFree cannot be true when symptoms are selected.',
        'Test 2: Exact error message required'
      );
      console.log('✔ Test 2: symptomFree: true with non-empty symptoms returns HTTP 400.');
    }

    // -------------------------------------------------------------
    // Test 3: symptomFree: false with symptoms succeeds
    // -------------------------------------------------------------
    {
      const { req, res } = createMockReqRes(
        {
          date: nextDayStr,
          flow: 'medium',
          symptoms: ['cramps', 'bloating'],
          symptomFree: false,
          mood: 'sensitive',
        },
        {},
        {},
        user
      );

      await upsertDailyLog(req, res);

      assert.strictEqual(res.getStatusCode(), 201, 'Test 3: Status must be 201');
      const data = res.getData();
      assert.strictEqual(data.status, 'success');
      assert.strictEqual(data.data.dailyLog.symptomFree, false, 'Test 3: symptomFree must be false');
      assert.strictEqual(data.data.dailyLog.symptoms.length, 2);
      console.log('✔ Test 3: symptomFree: false with symptoms succeeds.');
    }

    // -------------------------------------------------------------
    // Test 4: Omitted symptomFree defaults to false
    // -------------------------------------------------------------
    {
      const { req, res } = createMockReqRes(
        {
          date: fourthDayStr,
          flow: 'light',
          symptoms: ['fatigue'],
          mood: 'calm',
        },
        {},
        {},
        user
      );

      await upsertDailyLog(req, res);

      assert.strictEqual(res.getStatusCode(), 201, 'Test 4: Status must be 201');
      const data = res.getData();
      assert.strictEqual(data.status, 'success');
      assert.strictEqual(
        data.data.dailyLog.symptomFree,
        false,
        'Test 4: Omitted symptomFree must default to false'
      );
      console.log('✔ Test 4: Omitted symptomFree defaults to false.');
    }

    // -------------------------------------------------------------
    // Test 5: updateDailyLog rejects updating to symptomFree: true with existing symptoms
    // -------------------------------------------------------------
    {
      // Find the log created in Test 3 (which has symptoms: ['cramps', 'bloating'])
      const existingLog = await DailyLog.findOne({ userId: user._id, date: new Date(nextDayStr) });
      assert(existingLog, 'Existing log from Test 3 must exist');

      // Attempt to update symptomFree to true without clearing symptoms
      const { req, res } = createMockReqRes(
        {
          symptomFree: true,
        },
        { id: existingLog._id.toString() },
        {},
        user
      );

      await updateDailyLog(req, res);

      assert.strictEqual(res.getStatusCode(), 400, 'Test 5: updateDailyLog must reject symptomFree true with existing symptoms');
      assert.strictEqual(
        res.getData().message,
        'symptomFree cannot be true when symptoms are selected.'
      );
      console.log('✔ Test 5: updateDailyLog rejects symptomFree: true when symptoms exist.');
    }

    // -------------------------------------------------------------
    // Test 6: updateDailyLog succeeds when symptoms are cleared and symptomFree is set to true
    // -------------------------------------------------------------
    {
      const existingLog = await DailyLog.findOne({ userId: user._id, date: new Date(nextDayStr) });

      const { req, res } = createMockReqRes(
        {
          symptoms: [],
          symptomFree: true,
        },
        { id: existingLog._id.toString() },
        {},
        user
      );

      await updateDailyLog(req, res);

      assert.strictEqual(res.getStatusCode(), 200, 'Test 6: updateDailyLog succeeds with cleared symptoms');
      const data = res.getData();
      assert.strictEqual(data.data.dailyLog.symptomFree, true);
      assert.deepStrictEqual(data.data.dailyLog.symptoms, []);
      console.log('✔ Test 6: updateDailyLog succeeds when symptoms are cleared and symptomFree: true.');
    }

    // -------------------------------------------------------------
    // Test 7: Verify getDailyLogs and deleteDailyLog work intact
    // -------------------------------------------------------------
    {
      const { req: getReq, res: getRes } = createMockReqRes(
        {},
        {},
        { startDate: '2026-11-01', endDate: '2026-11-30' },
        user
      );

      await getDailyLogs(getReq, getRes);
      assert.strictEqual(getRes.getStatusCode(), 200);
      assert.strictEqual(getRes.getData().results >= 3, true);

      // Test delete
      const existingLog = await DailyLog.findOne({ userId: user._id, date: new Date(todayStr) });
      const { req: delReq, res: delRes } = createMockReqRes({}, { id: existingLog._id.toString() }, {}, user);

      await deleteDailyLog(delReq, delRes);
      assert.strictEqual(delRes.getStatusCode(), 200);

      const deletedCheck = await DailyLog.findById(existingLog._id);
      assert.strictEqual(deletedCheck, null, 'Deleted log must not exist');
      console.log('✔ Test 7: getDailyLogs and deleteDailyLog remain intact.');
    }

    console.log('\nAll 7 DailyLog symptomFree tests passed successfully!\n');
  } finally {
    // Cleanup test data
    await DailyLog.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });
    await mongoose.disconnect();
    console.log('Database cleanup completed.');
  }
};

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
