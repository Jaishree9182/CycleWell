/**
 * Lifestyle Guidance Service (CW-10A)
 * Deterministic, inclusive, non-diagnostic lifestyle guidance engine.
 */

const MS_PER_DAY = 86400000;
const RECENT_LOG_WINDOW_DAYS = 7;

const EDUCATIONAL_DISCLAIMER =
  'CycleWell provides general educational wellness guidance only. It does not diagnose medical conditions, prescribe medication, confirm ovulation, or replace advice from a qualified healthcare professional.';

const PHASE_GUIDANCE_MAP = {
  menstrual: {
    label: 'Menstrual Phase (Estimated)',
    confidenceNote:
      'Estimated from your active cycle start date and period length. Individual timing varies.',
    focusAreas: {
      nutrition:
        'Focus on warm, comforting meals, iron-rich whole foods like leafy greens and legumes, and steady hydration.',
      movement:
        'Favor gentle movement such as walking, light stretching, or restorative yoga based on your energy.',
      sleepRecovery:
        'Prioritize extra rest and a consistent wind-down routine if your energy feels lower.',
      stress:
        'Give yourself permission to slow down with quiet breaks, warmth, or gentle breathing exercises.',
    },
  },
  follicular: {
    label: 'Follicular Phase (Estimated)',
    confidenceNote:
      'Estimated from your active cycle day and average cycle length. This is a general wellness estimate.',
    focusAreas: {
      nutrition:
        'Include balanced meals with colorful vegetables, complex carbohydrates, and steady protein.',
      movement:
        'If energy feels higher, gradually explore brisk walking, strength work, or cardio you enjoy.',
      sleepRecovery:
        'Maintain a regular sleep and wake schedule to support steady daytime energy.',
      stress:
        'Channel focus into creative or planning tasks while keeping short midday pauses.',
    },
  },
  ovulatory_window: {
    label: 'Mid-Cycle Window (Estimated)',
    confidenceNote:
      'This mid-cycle window is an estimate based on your average cycle length and is not a confirmed biological event.',
    focusAreas: {
      nutrition:
        'Stay well hydrated and enjoy fiber-rich whole foods, fresh produce, and balanced meals.',
      movement:
        'Moderate to energetic movement—such as cycling, jogging, or group classes—can feel great if comfortable.',
      sleepRecovery:
        'Keep a consistent bedtime even on busier days to support overnight recovery.',
      stress:
        'Balance social or active schedules with brief moments of calm check-ins.',
    },
  },
  luteal: {
    label: 'Luteal Phase (Estimated)',
    confidenceNote:
      'Estimated from your active cycle day and average cycle length. Cycle timing can shift from month to month.',
    focusAreas: {
      nutrition:
        'Choose steady, nourishing meals with complex carbohydrates, healthy fats, and plenty of water.',
      movement:
        'Moderate, low-impact movement like pilates, swimming, or brisk walking can support comfort.',
      sleepRecovery:
        'Aim for a cool, dark sleep environment and an earlier wind-down if you feel fatigued.',
      stress:
        'Practice grounding habits like journaling, light stretching, or pacing your commitments.',
    },
  },
  general_wellness: {
    label: 'Cycle-Day Agnostic Guidance',
    confidenceNote:
      'Guidance is tailored to your overall wellness and recent logs rather than cycle-day phase estimates.',
    focusAreas: {
      nutrition:
        'Build regular, balanced meals with whole grains, protein, healthy fats, and consistent hydration.',
      movement:
        'Choose adaptable, enjoyable movement—such as walking, mobility work, or light strength training—matched to how you feel today.',
      sleepRecovery:
        'Support your body with a steady sleep schedule and restful evening routines.',
      stress:
        'Use brief daily check-ins, deep breathing, or gentle pauses to manage everyday stress.',
    },
  },
  extended_cycle: {
    label: 'Extended Cycle Guidance',
    confidenceNote:
      'Your current cycle has extended beyond your configured average length, so phase estimates are paused in favor of general guidance.',
    focusAreas: {
      nutrition:
        'Nourish yourself with regular, balanced meals and steady hydration throughout the day.',
      movement:
        'Listen to your energy levels and opt for gentle, supportive movement like walking or stretching.',
      sleepRecovery:
        'Prioritize consistent rest and restorative sleep routines.',
      stress:
        'Keep stress-management gentle and flexible; consider noting any changes in your daily logs.',
    },
  },
};

const FOOD_RECOMMENDATIONS_MAP = {
  menstrual: {
    title: 'Warm, Iron-Rich Comfort Foods',
    foods: [
      'Palak (spinach) and methi',
      'Moong dal and masoor dal',
      'Dates and raisins',
      'Sesame seeds (til)',
      'Warm vegetable khichdi',
      'Citrus fruits like orange or amla',
    ],
    nutritionalBenefits:
      'Provides dietary iron, plant protein, and vitamin C to support everyday energy and comfort during menstruation.',
    hydrationTip:
      'Sip warm water, ginger-infused water, or mild jeera water steadily throughout the day.',
    mealIdea:
      'Warm moong dal khichdi with sautéed palak and a side of plain curd (dahi).',
  },
  follicular: {
    title: 'Fresh, Energizing Whole Foods',
    foods: [
      'Sprouted moong or chana',
      'Oats and poha',
      'Seasonal fruits like papaya and berries',
      'Pumpkin seeds and almonds',
      'Fresh curd (dahi) or buttermilk',
      'Colorful vegetables like carrots and bell peppers',
    ],
    nutritionalBenefits:
      'Offers fiber, B-vitamins, and steady complex carbohydrates to support daily energy.',
    hydrationTip:
      'Keep a bottle of plain water nearby and include hydrating foods like cucumber or chaas.',
    mealIdea:
      'Vegetable poha topped with roasted peanuts and a bowl of fresh fruit.',
  },
  ovulatory_window: {
    title: 'Light, Fiber-Rich Balanced Meals',
    foods: [
      'Chickpeas (kabuli chana) and rajma',
      'Whole wheat roti or brown rice',
      'Cucumber, tomato, and leafy greens',
      'Flaxseeds and walnuts',
      'Fresh fruits like pomegranate and guava',
    ],
    nutritionalBenefits:
      'Combines dietary fiber, antioxidants, and plant-based fats for balanced everyday nourishment.',
    hydrationTip:
      'Drink plenty of plain water or coconut water, especially if you are active.',
    mealIdea:
      'Chana and cucumber salad with whole wheat roti and a glass of lightly spiced buttermilk.',
  },
  luteal: {
    title: 'Steady, Grounding Nourishment',
    foods: [
      'Sweet potato and roasted makhana',
      'Whole grains like ragi, jowar, or oats',
      'Bananas and soaked almonds',
      'Lentils and kidney beans (rajma)',
      'Sunflower seeds and peanuts',
    ],
    nutritionalBenefits:
      'Supplies complex carbohydrates, magnesium-rich whole foods, and fiber to help keep energy steady.',
    hydrationTip:
      'Stay consistent with water intake and enjoy warm herbal infusions like chamomile or mint.',
    mealIdea:
      'Rajma chawal with a fresh kachumber salad, or warm oats with banana and soaked almonds.',
  },
  general_wellness: {
    title: 'Balanced Everyday Wellness Foods',
    foods: [
      'Leafy greens (palak, amaranth)',
      'Lentils, beans, and roasted chana',
      'Whole grains (roti, rice, millets, oats)',
      'Fresh curd (dahi)',
      'Seasonal fruits, nuts, and seeds',
    ],
    nutritionalBenefits:
      'Supports overall daily nutrition with a balanced mix of fiber, protein, and essential micronutrients.',
    hydrationTip:
      'Aim for regular sips of water across the day rather than waiting until you feel thirsty.',
    mealIdea:
      'A balanced thali with dal, seasonal sabzi, whole wheat roti, rice, and a small bowl of curd.',
  },
  extended_cycle: {
    title: 'Gentle, Consistent Daily Nutrition',
    foods: [
      'Moong dal and chickpeas',
      'Whole grains like millets, oats, or brown rice',
      'Leafy greens and cooked vegetables',
      'Plain curd (dahi)',
      'Bananas, apples, and mixed nuts',
    ],
    nutritionalBenefits:
      'Focuses on steady, accessible nourishment without relying on cycle-day-specific assumptions.',
    hydrationTip:
      'Keep hydration simple and consistent with plain water or lightly infused water.',
    mealIdea:
      'Soft vegetable dalia or dal-rice with lightly spiced sautéed vegetables and curd.',
  },
};

const SEED_CYCLING_EVIDENCE_NOTE =
  'Scientific evidence supporting seed cycling for hormone regulation or menstrual-condition treatment is limited. Seeds can be enjoyed as ordinary, nourishing foods if suitable for you. Avoid any seeds if you have seed allergies or specific dietary restrictions.';

const FOLLICULAR_SEED_ENTRY = {
  title: 'Seed Cycling Education (Traditional Practice)',
  phaseAssociation: 'Follicular Phase (Traditional Approach)',
  seeds: [
    {
      name: 'Flaxseeds (Alsi)',
      foodUses: 'Sprinkle ground flaxseeds onto oatmeal, curd (dahi), smoothies, or roti dough.',
      nutritionalInfo: 'Provides dietary fiber, plant-based omega-3 fats, and lignans.',
    },
    {
      name: 'Pumpkin Seeds (Kaddu ke Beej)',
      foodUses: 'Enjoy lightly roasted as a snack or toss onto salads, poha, or soups.',
      nutritionalInfo: 'Contains plant protein, magnesium, zinc, and healthy unsaturated fats.',
    },
  ],
  traditionalContext:
    'In traditional wellness approaches, flaxseeds and pumpkin seeds are often paired with the first half of the cycle. This is a traditional food practice rather than a proven hormonal treatment.',
  evidenceAndSafetyNote: SEED_CYCLING_EVIDENCE_NOTE,
};

const LUTEAL_SEED_ENTRY = {
  title: 'Seed Cycling Education (Traditional Practice)',
  phaseAssociation: 'Luteal Phase (Traditional Approach)',
  seeds: [
    {
      name: 'Sesame Seeds (Til)',
      foodUses: 'Add toasted sesame seeds to stir-fries, chutneys, salads, or warm vegetable dishes.',
      nutritionalInfo: 'Provides calcium, iron, dietary fiber, and healthy fats.',
    },
    {
      name: 'Sunflower Seeds',
      foodUses: 'Mix into trail mixes, porridge, yogurt bowls, or roasted vegetable toppings.',
      nutritionalInfo: 'Offers vitamin E, selenium, plant protein, and unsaturated fats.',
    },
  ],
  traditionalContext:
    'In traditional wellness approaches, sesame seeds and sunflower seeds are often paired with the second half of the cycle. This is a traditional food practice rather than a proven hormonal treatment.',
  evidenceAndSafetyNote: SEED_CYCLING_EVIDENCE_NOTE,
};

const GENERAL_SEED_ENTRY = {
  title: 'Seed Cycling Education (Traditional Practice)',
  phaseAssociation: 'Cycle-Day Independent Overview',
  seeds: [
    {
      name: 'Flaxseeds, Pumpkin, Sesame & Sunflower Seeds',
      foodUses: 'Include a variety of everyday seeds in porridge, curd, salads, chutneys, or snacks.',
      nutritionalInfo: 'Everyday seeds offer fiber, plant protein, minerals, and healthy fats.',
    },
  ],
  traditionalContext:
    'Seed cycling is a traditional wellness practice that pairs different seeds with cycle phases. Because your guidance is currently cycle-day independent, seeds are not assigned to an estimated phase.',
  evidenceAndSafetyNote: SEED_CYCLING_EVIDENCE_NOTE,
};

const SEED_CYCLING_GUIDANCE_MAP = {
  menstrual: GENERAL_SEED_ENTRY,
  follicular: FOLLICULAR_SEED_ENTRY,
  ovulatory_window: GENERAL_SEED_ENTRY,
  luteal: LUTEAL_SEED_ENTRY,
  general_wellness: GENERAL_SEED_ENTRY,
  extended_cycle: GENERAL_SEED_ENTRY,
};

const SYMPTOM_SUGGESTIONS_MAP = {
  cramps: {
    symptom: 'cramps',
    title: 'Ease physical tension',
    suggestion:
      'Try a warm compress on your lower abdomen, gentle hip-opening stretches, and warm fluids.',
  },
  fatigue: {
    symptom: 'fatigue',
    title: 'Support low energy',
    suggestion:
      'Pace your tasks today, take short rest breaks, and choose light movement over intense workouts.',
  },
  bloating: {
    symptom: 'bloating',
    title: 'Comfort for bloating',
    suggestion:
      'Sip water or herbal tea steadily, eat smaller balanced meals, and try a gentle walk.',
  },
  headache: {
    symptom: 'headache',
    title: 'Gentle headache relief',
    suggestion:
      'Rest in a dimly lit space, hydrate well, and take screen breaks.',
  },
  insomnia: {
    symptom: 'insomnia',
    title: 'Wind-down support',
    suggestion:
      'Dim lights an hour before bed, keep your room cool, and try slow breathing before sleep.',
  },
  backache: {
    symptom: 'backache',
    title: 'Lower-back comfort',
    suggestion:
      'Gentle cat-cow stretches, supportive seating, or a warm shower can help ease stiffness.',
  },
  breast_tenderness: {
    symptom: 'breast_tenderness',
    title: 'Upper-body comfort',
    suggestion:
      'Wear a comfortable, supportive bra and favor low-impact movement.',
  },
  nausea: {
    symptom: 'nausea',
    title: 'Gentle digestion',
    suggestion:
      'Opt for bland, easily digestible foods and small sips of water.',
  },
  acne: {
    symptom: 'acne',
    title: 'Gentle skin care',
    suggestion:
      'Keep your skincare routine simple and gentle, and stay hydrated.',
  },
};

function toUtcMidnight(dateInput) {
  if (!dateInput) return null;
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function diffDays(d1, d2) {
  const utc1 = Date.UTC(d1.getUTCFullYear(), d1.getUTCMonth(), d1.getUTCDate());
  const utc2 = Date.UTC(d2.getUTCFullYear(), d2.getUTCMonth(), d2.getUTCDate());
  return Math.round((utc2 - utc1) / MS_PER_DAY);
}

function normalizeCycleSettings(cycleSettings) {
  const rawCycleLen = Number(cycleSettings?.averageCycleLength);
  const rawPeriodLen = Number(cycleSettings?.averagePeriodLength);

  const averageCycleLength =
    Number.isFinite(rawCycleLen) && rawCycleLen >= 15 && rawCycleLen <= 60
      ? Math.round(rawCycleLen)
      : 28;

  const averagePeriodLength =
    Number.isFinite(rawPeriodLen) && rawPeriodLen >= 1 && rawPeriodLen <= 15
      ? Math.round(rawPeriodLen)
      : 5;

  return { averageCycleLength, averagePeriodLength };
}

function normalizeHealthPreferences(healthPreferences) {
  const validStatuses = ['NOT_SET', 'SELECTED', 'NONE', 'PREFER_NOT_TO_SAY'];
  const validConditions = ['PCOS', 'IRREGULAR_CYCLES', 'SEVERE_PMS'];

  const status = validStatuses.includes(healthPreferences?.preferenceStatus)
    ? healthPreferences.preferenceStatus
    : 'NOT_SET';

  const rawConditions = Array.isArray(healthPreferences?.conditions)
    ? healthPreferences.conditions
    : [];

  const conditions =
    status === 'SELECTED'
      ? rawConditions.filter((c) => validConditions.includes(c))
      : [];

  return { preferenceStatus: status, conditions };
}

function collectRecentSymptoms(logs, nowUtc) {
  if (!Array.isArray(logs) || logs.length === 0) return [];

  const sortedRecent = logs
    .filter((log) => {
      if (!log || typeof log !== 'object') return false;
      const logDate = toUtcMidnight(log.date);
      if (!logDate) return false;
      const age = diffDays(logDate, nowUtc);
      return age >= 0 && age <= RECENT_LOG_WINDOW_DAYS;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const seen = new Set();
  const orderedSymptoms = [];

  for (const log of sortedRecent) {
    if (!Array.isArray(log.symptoms)) continue;
    for (const sym of log.symptoms) {
      if (typeof sym === 'string' && SYMPTOM_SUGGESTIONS_MAP[sym] && !seen.has(sym)) {
        seen.add(sym);
        orderedSymptoms.push(sym);
      }
    }
  }

  return orderedSymptoms;
}

function determinePhase({ activeCycle, cycleSettings, preferences, nowUtc }) {
  const isConditionAgnostic =
    preferences.conditions.includes('PCOS') ||
    preferences.conditions.includes('IRREGULAR_CYCLES');

  if (isConditionAgnostic) {
    return {
      mode: 'cycle_day_agnostic',
      phaseKey: 'general_wellness',
      cycleDay: null,
      isEstimated: false,
    };
  }

  const startUtc = activeCycle ? toUtcMidnight(activeCycle.startDate) : null;
  if (!activeCycle || !startUtc) {
    return {
      mode: 'general_guidance',
      phaseKey: 'general_wellness',
      cycleDay: null,
      isEstimated: false,
    };
  }

  const cycleDay = diffDays(startUtc, nowUtc) + 1;
  if (cycleDay < 1) {
    return {
      mode: 'general_guidance',
      phaseKey: 'general_wellness',
      cycleDay: null,
      isEstimated: false,
    };
  }

  if (cycleDay > cycleSettings.averageCycleLength) {
    return {
      mode: 'general_guidance',
      phaseKey: 'extended_cycle',
      cycleDay,
      isEstimated: false,
    };
  }

  const periodLen =
    Number.isFinite(Number(activeCycle.periodLength)) && Number(activeCycle.periodLength) >= 1
      ? Math.min(Math.round(Number(activeCycle.periodLength)), cycleSettings.averageCycleLength)
      : cycleSettings.averagePeriodLength;

  if (cycleDay <= periodLen) {
    return { mode: 'phase_estimated', phaseKey: 'menstrual', cycleDay, isEstimated: true };
  }

  const estimatedMidCycle = Math.max(periodLen + 2, cycleSettings.averageCycleLength - 14);
  const ovulStart = Math.max(periodLen + 1, estimatedMidCycle - 1);
  const ovulEnd = Math.min(cycleSettings.averageCycleLength, estimatedMidCycle + 1);

  if (cycleDay < ovulStart) {
    return { mode: 'phase_estimated', phaseKey: 'follicular', cycleDay, isEstimated: true };
  }

  if (cycleDay <= ovulEnd) {
    return { mode: 'phase_estimated', phaseKey: 'ovulatory_window', cycleDay, isEstimated: true };
  }

  return { mode: 'phase_estimated', phaseKey: 'luteal', cycleDay, isEstimated: true };
}

/**
 * Generate deterministic personalized lifestyle guidance.
 *
 * @param {object} params
 * @param {string|object} [params.userId]
 * @param {Date|string} [params.currentDate]
 * @param {object} [params.mockData]
 * @returns {Promise<object>}
 */
async function generateLifestyleGuidance({ userId, currentDate = new Date(), mockData = null } = {}) {
  const nowUtc = toUtcMidnight(currentDate) || toUtcMidnight(new Date());

  let user = mockData?.user || null;
  let cycles = Array.isArray(mockData?.cycles) ? mockData.cycles : [];
  let logs = Array.isArray(mockData?.logs) ? mockData.logs : [];

  if (!mockData && userId) {
    const User = require('../models/User');
    const Cycle = require('../models/Cycle');
    const DailyLog = require('../models/DailyLog');
    const windowStart = new Date(nowUtc.getTime() - RECENT_LOG_WINDOW_DAYS * MS_PER_DAY);
    const [dbUser, dbCycles, dbLogs] = await Promise.all([
      User.findById(userId).lean(),
      Cycle.find({ userId }).sort({ isOngoing: -1, startDate: -1 }).limit(5).lean(),
      DailyLog.find({ userId, date: { $gte: windowStart, $lte: nowUtc } })
        .sort({ date: -1 })
        .lean(),
    ]);
    user = dbUser;
    cycles = Array.isArray(dbCycles) ? dbCycles : [];
    logs = Array.isArray(dbLogs) ? dbLogs : [];
  }

  const cycleSettings = normalizeCycleSettings(user?.cycleSettings);
  const preferences = normalizeHealthPreferences(user?.healthPreferences);

  const activeCycle =
    cycles.find((c) => c && typeof c === 'object' && c.isOngoing && toUtcMidnight(c.startDate)) ||
    null;

  const { mode, phaseKey, cycleDay, isEstimated } = determinePhase({
    activeCycle,
    cycleSettings,
    preferences,
    nowUtc,
  });

  const template = PHASE_GUIDANCE_MAP[phaseKey] || PHASE_GUIDANCE_MAP.general_wellness;
  const foodTemplate = FOOD_RECOMMENDATIONS_MAP[phaseKey] || FOOD_RECOMMENDATIONS_MAP.general_wellness;
  const seedTemplate = SEED_CYCLING_GUIDANCE_MAP[phaseKey] || SEED_CYCLING_GUIDANCE_MAP.general_wellness;
  const focusAreas = { ...template.focusAreas };

  if (preferences.conditions.includes('SEVERE_PMS')) {
    focusAreas.stress = `${focusAreas.stress} If you notice intense pre-period shifts, gentle pacing, steady meals, and extra rest can be especially supportive.`;
  }

  const recentSymptoms = collectRecentSymptoms(logs, nowUtc);
  const symptomSuggestions = recentSymptoms.map((sym) => SYMPTOM_SUGGESTIONS_MAP[sym]);

  return {
    mode,
    phase: {
      key: phaseKey,
      label: template.label,
      cycleDay,
      isEstimated,
      confidenceNote: template.confidenceNote,
    },
    focusAreas,
    foodRecommendations: {
      ...foodTemplate,
      foods: [...foodTemplate.foods],
    },
    seedCyclingGuidance: {
      ...seedTemplate,
      seeds: seedTemplate.seeds.map((seed) => ({ ...seed })),
    },
    symptomSuggestions,
    disclaimer: EDUCATIONAL_DISCLAIMER,
  };
}

module.exports = {
  generateLifestyleGuidance,
  EDUCATIONAL_DISCLAIMER,
};
