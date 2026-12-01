/**
 * Phase-aware seed cycling guidance resolver built strictly on CycleWell's
 * existing backend phase calculation and user cycle/health preference state.
 *
 * Rules:
 * - Menstrual / Follicular (estimated): highlight Flax Seeds (Alsi) + Pumpkin Seeds (Kaddu ke Beej)
 * - Ovulatory Window / Luteal (estimated): highlight Sesame Seeds (Til) + Sunflower Seeds (Surajmukhi Beej)
 * - Irregular cycles (PCOS / IRREGULAR_CYCLES), extended cycles, missing dates,
 *   or unavailable/unestimated phases NEVER infer or highlight a phase-assigned seed pair.
 */

import flaxSeedsImg from '../assets/seeds/flax-seeds.jpg';
import pumpkinSeedsImg from '../assets/seeds/pumpkin-seeds.jpg';
import sesameSeedsImg from '../assets/seeds/sesame-seeds.jpg';
import sunflowerSeedsImg from '../assets/seeds/sunflower-seeds.jpg';

export const SEED_CYCLING_DISCLAIMER =
  'Optional wellness practice: Seed cycling is a traditional food-based habit and is not clinically proven to balance hormones or treat menstrual conditions. Enjoy seeds as everyday nourishing foods if suitable for you, and avoid any seeds if you have allergies or dietary restrictions.';

export const PHASE_ONE_SEEDS = [
  {
    id: 'flax',
    name: 'Flax Seeds',
    localName: 'Alsi',
    fullName: 'Flax Seeds (Alsi)',
    phaseGroup: 'menstrual_follicular',
    phaseTag: 'Menstrual & Follicular',
    suggestedQuantity: '1 tbsp (~10 g) daily, freshly ground',
    shortDescription: 'Fiber, plant omega-3 (ALA), and lignans. Grind fresh before stirring into yogurt, oats, or smoothies.',
    nutritionalInfo:
      'Rich in dietary fiber, plant-based omega-3 fats (ALA), and dietary lignans.',
    preparationTips:
      'Grind whole flax seeds shortly before eating for easier digestion, then stir into warm oatmeal, yogurt/curd (dahi), smoothies, or roti dough.',
    imageSrc: flaxSeedsImg,
    imageAlt: 'Flax Seeds (Alsi)',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin Seeds',
    localName: 'Kaddu ke Beej',
    fullName: 'Pumpkin Seeds (Kaddu ke Beej)',
    phaseGroup: 'menstrual_follicular',
    phaseTag: 'Menstrual & Follicular',
    suggestedQuantity: '1 tbsp (~10–12 g) daily',
    shortDescription: 'Zinc, magnesium, and plant protein. Enjoy raw or lightly roasted over salads, soups, or breakfast bowls.',
    nutritionalInfo:
      'Provides zinc, magnesium, plant-based iron, protein, and unsaturated fatty acids.',
    preparationTips:
      'Enjoy raw or lightly dry-roasted on low heat. Sprinkle over salads, soups, poha, or warm porridge, or blend into a gentle seed butter.',
    imageSrc: pumpkinSeedsImg,
    imageAlt: 'Pumpkin Seeds (Kaddu ke Beej)',
  },
];

export const PHASE_TWO_SEEDS = [
  {
    id: 'sesame',
    name: 'Sesame Seeds',
    localName: 'Til',
    fullName: 'Sesame Seeds (Til)',
    phaseGroup: 'ovulatory_luteal',
    phaseTag: 'Ovulatory & Luteal',
    suggestedQuantity: '1 tbsp (~10 g) daily',
    shortDescription: 'Calcium, iron, and lignans. Lightly toast until fragrant or whisk tahini into warm bowls and dressings.',
    nutritionalInfo:
      'Supplies calcium, iron, trace minerals, dietary fiber, and healthy unsaturated fats.',
    preparationTips:
      'Lightly toast until fragrant, grind into chutneys or dressings, or whisk 1 tablespoon of tahini into warm grain bowls and vegetables.',
    imageSrc: sesameSeedsImg,
    imageAlt: 'Sesame Seeds (Til)',
  },
  {
    id: 'sunflower',
    name: 'Sunflower Seeds',
    localName: 'Surajmukhi Beej',
    fullName: 'Sunflower Seeds (Surajmukhi Beej)',
    phaseGroup: 'ovulatory_luteal',
    phaseTag: 'Ovulatory & Luteal',
    suggestedQuantity: '1 tbsp (~10–12 g) daily',
    shortDescription: 'Vitamin E, selenium, and folate. Choose unsalted kernels for yogurt bowls, porridge, or seed butter.',
    nutritionalInfo:
      'Good source of vitamin E, selenium, folate, magnesium, and balanced plant fats.',
    preparationTips:
      'Choose raw or gently roasted unsalted kernels. Mix into yogurt bowls, trail mixes, porridge, or use as a toasted topping on roasted dishes.',
    imageSrc: sunflowerSeedsImg,
    imageAlt: 'Sunflower Seeds (Surajmukhi Beej)',
  },
];

export const ALL_CULINARY_SEEDS = [...PHASE_ONE_SEEDS, ...PHASE_TWO_SEEDS];

function buildAllSeedsWithHighlight(recommendedIds = []) {
  const recommendedSet = new Set(recommendedIds);
  return ALL_CULINARY_SEEDS.map((seed) => ({
    ...seed,
    isRecommended: recommendedSet.has(seed.id),
  }));
}

function hasValidNonFutureStartDate(startDate) {
  if (!startDate) return false;
  const parsed = new Date(startDate);
  if (Number.isNaN(parsed.getTime())) return false;

  const startUtc = Date.UTC(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate()
  );
  const now = new Date();
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  return startUtc <= todayUtc;
}

/**
 * Derive current seed cycling recommendations without inventing/inferring a phase
 * when cycle dates, cycle status, or preferences do not support phase estimation.
 *
 * @param {object} params
 * @param {object|null} [params.guidance] - Response payload from GET /api/lifestyle-guidance
 * @param {object|null|undefined} [params.activeCycle] - Active ongoing cycle from CycleContext
 * @param {boolean} [params.cyclesLoading] - Whether CycleContext is still loading cycles
 * @param {object|null} [params.user] - Authenticated user object from AuthContext
 * @returns {object} Structured recommendation state for UI rendering
 */
export function resolveSeedRecommendation({
  guidance = null,
  activeCycle = undefined,
  cyclesLoading = false,
  user = null,
} = {}) {
  const conditions =
    user?.healthPreferences?.preferenceStatus === 'SELECTED' &&
    Array.isArray(user?.healthPreferences?.conditions)
      ? user.healthPreferences.conditions
      : [];

  const isIrregularPreference =
    conditions.includes('PCOS') || conditions.includes('IRREGULAR_CYCLES');

  if (isIrregularPreference || guidance?.mode === 'cycle_day_agnostic') {
    return {
      status: 'irregular',
      hasPhaseMatch: false,
      title: 'Seed Cycling',
      badgeLabel: 'Cycle-Day Independent',
      headline: 'All four seeds are shown without a phase assignment',
      description:
        'Because your profile notes irregular cycles or PCOS patterns, CycleWell avoids guessing a calendar phase. Enjoy any of these seeds simply as everyday nourishing foods.',
      actionLink: { to: '/conditions', label: 'Review Health Preferences' },
      seeds: [],
      allSeeds: buildAllSeedsWithHighlight([]),
      referenceSeeds: ALL_CULINARY_SEEDS,
      disclaimer: SEED_CYCLING_DISCLAIMER,
    };
  }

  if (activeCycle !== undefined && !cyclesLoading) {
    if (!activeCycle) {
      return {
        status: 'missing_cycle',
        hasPhaseMatch: false,
        title: 'Seed Cycling',
        badgeLabel: 'Cycle Dates Needed',
        headline: 'Log your active cycle to highlight a phase pairing',
        description:
          'You do not have an active cycle recorded right now, so CycleWell does not assign a phase-specific pairing. All four culinary seeds are shown below.',
        actionLink: { to: '/cycles', label: 'Log Active Cycle' },
        seeds: [],
        allSeeds: buildAllSeedsWithHighlight([]),
        referenceSeeds: ALL_CULINARY_SEEDS,
        disclaimer: SEED_CYCLING_DISCLAIMER,
      };
    }

    if (!hasValidNonFutureStartDate(activeCycle.startDate)) {
      return {
        status: 'missing_dates',
        hasPhaseMatch: false,
        title: 'Seed Cycling',
        badgeLabel: 'Valid Date Needed',
        headline: 'Cycle start date is missing or set in the future',
        description:
          'Phase-aligned highlighting requires a valid cycle start date on or before today so CycleWell never guesses an inaccurate phase.',
        actionLink: { to: '/cycles', label: 'Update Cycle Dates' },
        seeds: [],
        allSeeds: buildAllSeedsWithHighlight([]),
        referenceSeeds: ALL_CULINARY_SEEDS,
        disclaimer: SEED_CYCLING_DISCLAIMER,
      };
    }
  }

  const phaseKey = guidance?.phase?.key;
  const phaseLabel = guidance?.phase?.label || 'Phase Unavailable';
  const cycleDay = guidance?.phase?.cycleDay ?? null;
  const isEstimated = Boolean(guidance?.phase?.isEstimated);

  if (phaseKey === 'extended_cycle') {
    return {
      status: 'extended',
      hasPhaseMatch: false,
      title: 'Seed Cycling',
      badgeLabel: phaseLabel,
      headline: 'Phase estimation is paused for your extended cycle',
      description:
        'Your current cycle has continued beyond your configured average cycle length. Rather than guessing a late phase, all four seeds are shown without a phase highlight.',
      actionLink: { to: '/cycles', label: 'Review Cycles' },
      seeds: [],
      allSeeds: buildAllSeedsWithHighlight([]),
      referenceSeeds: ALL_CULINARY_SEEDS,
      disclaimer: SEED_CYCLING_DISCLAIMER,
    };
  }

  if (!guidance || !guidance.phase || guidance.mode !== 'phase_estimated' || !isEstimated) {
    return {
      status: 'unavailable',
      hasPhaseMatch: false,
      title: 'Seed Cycling',
      badgeLabel: 'Phase Unavailable',
      headline: 'Cycle phase is currently unavailable',
      description:
        'CycleWell only highlights phase-matched seeds when an active cycle phase can be reliably estimated. All four seeds are shown below for general reference.',
      actionLink: { to: '/cycles', label: 'Manage Cycles' },
      seeds: [],
      allSeeds: buildAllSeedsWithHighlight([]),
      referenceSeeds: ALL_CULINARY_SEEDS,
      disclaimer: SEED_CYCLING_DISCLAIMER,
    };
  }

  if (phaseKey === 'menstrual' || phaseKey === 'follicular') {
    return {
      status: 'phase_matched',
      hasPhaseMatch: true,
      phaseKey,
      phaseLabel,
      cycleDay,
      phaseGroup: 'follicular_group',
      title: 'Seed Cycling',
      badgeLabel: phaseLabel,
      combinationTitle: 'Flax Seeds (Alsi) & Pumpkin Seeds (Kaddu ke Beej)',
      combinationSubtitle:
        phaseKey === 'menstrual'
          ? 'Highlighted for the menstrual & follicular first half of your cycle'
          : 'Highlighted for the follicular first half of your cycle',
      dailyServingSummary: 'About 1 tbsp ground flax seeds + 1 tbsp pumpkin seeds daily',
      seeds: PHASE_ONE_SEEDS.map((seed) => ({ ...seed, isRecommended: true })),
      allSeeds: buildAllSeedsWithHighlight(['flax', 'pumpkin']),
      disclaimer: SEED_CYCLING_DISCLAIMER,
    };
  }

  if (
    phaseKey === 'ovulatory_window' ||
    phaseKey === 'ovulatory' ||
    phaseKey === 'luteal'
  ) {
    return {
      status: 'phase_matched',
      hasPhaseMatch: true,
      phaseKey,
      phaseLabel,
      cycleDay,
      phaseGroup: 'luteal_group',
      title: 'Seed Cycling',
      badgeLabel: phaseLabel,
      combinationTitle: 'Sesame Seeds (Til) & Sunflower Seeds (Surajmukhi Beej)',
      combinationSubtitle:
        phaseKey === 'luteal'
          ? 'Highlighted for the luteal second half of your cycle'
          : 'Highlighted for the ovulatory & luteal second half of your cycle',
      dailyServingSummary: 'About 1 tbsp sesame seeds + 1 tbsp sunflower seeds daily',
      seeds: PHASE_TWO_SEEDS.map((seed) => ({ ...seed, isRecommended: true })),
      allSeeds: buildAllSeedsWithHighlight(['sesame', 'sunflower']),
      disclaimer: SEED_CYCLING_DISCLAIMER,
    };
  }

  return {
    status: 'unavailable',
    hasPhaseMatch: false,
    title: 'Seed Cycling',
    badgeLabel: 'Phase Unavailable',
    headline: 'Cycle phase is currently unavailable',
    description:
      'CycleWell could not match your current cycle information to an estimated phase and does not guess unverified phases.',
    actionLink: { to: '/cycles', label: 'Manage Cycles' },
    seeds: [],
    allSeeds: buildAllSeedsWithHighlight([]),
    referenceSeeds: ALL_CULINARY_SEEDS,
    disclaimer: SEED_CYCLING_DISCLAIMER,
  };
}
