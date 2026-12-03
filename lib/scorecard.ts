import type {
  CategoryScoreKey,
  CategoryScores,
  Kite,
  ScorecardSource,
  StructuredReview,
} from './types';

export interface ScorecardCategoryMeta {
  key: CategoryScoreKey;
  label: string;
  shortLabel: string;
  description: string;
  group: 'big_air' | 'all_round';
}

/**
 * Multi-category 1-10 scorecard modeled on Jason Montreal's 4 core Big Air pillars
 * (Boosting, Hangtime, Looping, Confidence) plus 3 all-discipline use categories
 * (Low-End & Range, Freeride & All-Round, Wave & Drift) so wave, foil, lightwind,
 * and freeride kites are evaluated fairly alongside pure big air models.
 */
export const SCORECARD_CATEGORIES: ScorecardCategoryMeta[] = [
  {
    key: 'boosting',
    label: 'Boosting',
    shortLabel: 'Boost',
    description: 'Vertical lift, peak jump height, and takeoff sweet spot.',
    group: 'big_air',
  },
  {
    key: 'hangtime',
    label: 'Hangtime',
    shortLabel: 'Hangtime',
    description: 'Float, glide off the apex, board-offs, and soft landings.',
    group: 'big_air',
  },
  {
    key: 'looping',
    label: 'Looping',
    shortLabel: 'Looping',
    description: 'Turn speed, pull control, and reliable catch through the arc.',
    group: 'big_air',
  },
  {
    key: 'confidence',
    label: 'Confidence Building',
    shortLabel: 'Confidence',
    description: 'Gust stability, predictability, and ease of progression.',
    group: 'big_air',
  },
  {
    key: 'low_end',
    label: 'Low-End & Wind Range',
    shortLabel: 'Low-End',
    description: 'Light-wind grunt, upwind drive, and usable wind window.',
    group: 'all_round',
  },
  {
    key: 'freeride',
    label: 'Freeride & All-Round',
    shortLabel: 'Freeride',
    description: 'Everyday cruising comfort, depower feel, and session versatility.',
    group: 'all_round',
  },
  {
    key: 'wave_drift',
    label: 'Wave & Drift',
    shortLabel: 'Wave / Drift',
    description: 'Down-the-line drift, slack-line stability, and surf turning.',
    group: 'all_round',
  },
];

export interface ResolvedKiteScorecard {
  scores: CategoryScores;
  source: ScorecardSource;
  sourceLabel: string;
  sourceDetail: string;
  jasonVideoUrl: string | null;
  bigAirAvg: number;
  allRoundAvg: number;
}

function clampScore(val: number): number {
  const clamped = Math.max(3.0, Math.min(9.8, val));
  return Math.round(clamped * 10) / 10;
}

const TURNING_SPEED_PTS: Record<Kite['turning_speed'], number> = {
  slow: -1.1,
  medium: -0.35,
  'medium-fast': 0.25,
  fast: 0.75,
  'very-fast': 1.15,
};

const ASPECT_RATIO_BOOST_PTS: Record<Kite['aspect_ratio'], number> = {
  low: -0.7,
  medium: -0.1,
  'medium-high': 0.35,
  high: 0.75,
  'very-high': 1.0,
};

const ASPECT_RATIO_LOOP_PTS: Record<Kite['aspect_ratio'], number> = {
  low: 0.25,
  medium: 0.45,
  'medium-high': 0.3,
  high: -0.05,
  'very-high': -0.7,
};

/**
 * Deterministic 1-10 category estimator calibrated to Jason Montreal's benchmark scale.
 * Uses only physical kite specs and discipline scores (never reads reviews or buy_links).
 */
export function inferCategoryScoresFromSpecs(kite: Kite): CategoryScores {
  const ds = kite.discipline_scores;
  const isFoil = kite.canopy_shape === 'foil' || kite.strut_count === 0;
  const isFiveStrut = kite.strut_count >= 5;
  const isOneStrut = kite.strut_count === 1;
  const premiumFrame = kite.aluula ? 0.55 : kite.brainchild ? 0.35 : 0;
  const windSpan = Math.max(10, kite.wind_range_high - kite.wind_range_low);
  const beginnerFriendly = kite.skill_level.includes('beginner');
  const advancedOnly =
    kite.skill_level.length === 1 && kite.skill_level[0] === 'advanced';

  // 1. Boosting: big_air discipline + aspect ratio + frame stiffness + 5-strut hold
  let boosting =
    3.6 +
    (ds.big_air / 100) * 4.7 +
    ASPECT_RATIO_BOOST_PTS[kite.aspect_ratio] * 0.55 +
    premiumFrame +
    (isFiveStrut ? 0.2 : 0) +
    (isOneStrut ? -0.5 : 0);
  if (isFoil && ds.big_air >= 75) boosting += 0.4;

  // 2. Hangtime: big_air + aspect ratio glide + foil/5-strut canopy lift + aluula
  const hangtime =
    3.5 +
    (ds.big_air / 100) * 4.4 +
    ASPECT_RATIO_BOOST_PTS[kite.aspect_ratio] * 0.75 +
    (kite.aluula ? 0.55 : kite.brainchild ? 0.2 : 0) +
    (isFiveStrut ? 0.3 : 0) +
    (isFoil ? 0.8 : 0) +
    (kite.canopy_shape === 'c' ? -0.8 : 0);

  // 3. Looping: turning speed + big_air/freestyle crossover + moderate AR + light frame
  const looping =
    4.6 +
    (ds.big_air / 100) * 2.5 +
    (ds.freestyle / 100) * 0.9 +
    TURNING_SPEED_PTS[kite.turning_speed] +
    ASPECT_RATIO_LOOP_PTS[kite.aspect_ratio] +
    (kite.brainchild ? 0.45 : kite.aluula ? 0.25 : 0) +
    (isFoil ? -2.2 : 0) +
    (isOneStrut ? -0.9 : 0);

  // 4. Confidence Building: beginner accessibility, relaunch, depower, balanced/sheet-and-go feel
  const confidence =
    5.4 +
    (beginnerFriendly ? 1.0 : 0) +
    (advancedOnly ? -1.35 : 0) +
    (kite.relaunch === 'easy' ? 0.7 : kite.relaunch === 'hard' ? -1.2 : 0) +
    ((kite.depower_range - 7) * 0.35) +
    (kite.flying_style === 'sheet-and-go' ? 0.45 : kite.flying_style === 'active' ? -0.55 : 0.2) +
    (kite.bar_pressure === 'heavy' ? -0.45 : kite.bar_pressure === 'light' ? 0.2 : 0.1) +
    (isFoil ? -1.4 : 0) +
    (kite.canopy_shape === 'c' ? -1.1 : 0);

  // 5. Low-End & Wind Range: low_end_power + usable wind span + light frame / foil
  const low_end =
    3.8 +
    (kite.low_end_power / 10) * 3.8 +
    Math.min(1.1, Math.max(-0.5, (windSpan - 16) * 0.08)) +
    (kite.aluula ? 0.65 : kite.brainchild ? 0.3 : 0) +
    (isFiveStrut ? -0.45 : 0) +
    (isOneStrut ? 0.5 : 0) +
    (isFoil ? 0.8 : 0);

  // 6. Freeride & All-Round: freeride discipline + depower + relaunch + multi-skill spread
  const freeride =
    3.2 +
    (ds.freeride / 100) * 4.5 +
    ((kite.depower_range - 7) * 0.22) +
    (kite.relaunch === 'easy' ? 0.3 : kite.relaunch === 'hard' ? -0.7 : 0) +
    (kite.aluula ? 0.25 : kite.brainchild ? 0.2 : 0) +
    (isFoil ? -0.6 : 0);

  // 7. Wave & Drift: wave discipline + foil/drift crossover + fewer struts + fast turning
  const wave_drift =
    2.6 +
    (ds.wave / 100) * 5.6 +
    (ds.foil / 100) * 0.55 +
    (isFiveStrut ? -0.9 : 0) +
    (isFoil ? -1.4 : 0) +
    (kite.aluula ? 0.35 : kite.brainchild ? 0.25 : 0) +
    (TURNING_SPEED_PTS[kite.turning_speed] * 0.25);

  return {
    boosting: clampScore(boosting),
    hangtime: clampScore(hangtime),
    looping: clampScore(looping),
    confidence: clampScore(confidence),
    low_end: clampScore(low_end),
    freeride: clampScore(freeride),
    wave_drift: clampScore(wave_drift),
  };
}

interface SignalRule {
  category: CategoryScoreKey;
  positive: RegExp;
  negative: RegExp;
}

const REVIEW_SIGNAL_RULES: SignalRule[] = [
  {
    category: 'boosting',
    positive: /\b(huge boost|monster boost|explosive lift|vertical lift|boosts? high|standout boost|top.?tier boost|massive height|impressive lift)\b/i,
    negative: /\b(less boost|lacks? boost|fall[s]? short on boost|not a pure booster|below top boosters|weaker boost|harder to time boost)\b/i,
  },
  {
    category: 'hangtime',
    positive: /\b(huge hang ?time|endless hang ?time|incredible float|soft landings?|floaty|extended hang ?time|best hang ?time|great for board.?offs?)\b/i,
    negative: /\b(less hang ?time|lacks? hang ?time|hot landings?|drops? fast|weaker hang ?time|not great for board.?offs?)\b/i,
  },
  {
    category: 'looping',
    positive: /\b(fast loop|tight loop|clean loop|reliable catch|loops? effortlessly|loop machine|forgiving on the catch|double loop|great looper)\b/i,
    negative: /\b(slower loop|wide looping arc|harder to loop|choke through loops|not a looping kite|not ideal for first loops|demanding loop|yank in loops)\b/i,
  },
  {
    category: 'confidence',
    positive: /\b(confidence|forgiving|predictable|easy to fly|approachable|stable in gusts|intuitive|user.?friendly|builds? confidence)\b/i,
    negative: /\b(demanding|unforgiving|intimidating|twitchy|heavy bar pressure|heaviest bar|canopy flaps?|wobbles?|back.?stalls?|oversteer|tricky|steep learning)\b/i,
  },
  {
    category: 'low_end',
    positive: /\b(great low.?end|strong low.?end|massive wind range|exceptional wind range|light.?wind|impressive low.?end|pulls? early|upwind drive)\b/i,
    negative: /\b(weak low.?end|poor low.?end|narrow low.?end|needs? wind|wants? power|not a light.?wind)\b/i,
  },
  {
    category: 'freeride',
    positive: /\b(all.?round|versatile|do.?it.?all|freeride|cruising|comfortable|quiver killer|multi.?discipline)\b/i,
    negative: /\b(limited versatility|specialized|single.?discipline|physically demanding|arm fatigue|joint fatigue)\b/i,
  },
  {
    category: 'wave_drift',
    positive: /\b(drift|down.?the.?line|surf|wave riding|slack.?line|pivots? on a dime|stays? in the air|foil)\b/i,
    negative: /\b(not for waves|poor drift|limited.*wave|hindenburg|overflies? in waves)\b/i,
  },
];

/**
 * Infers calibrated 1-10 category scores for non-Jason-Montreal reviewed kites
 * by anchoring to the spec model and nudging each axis using structured review
 * rating + concrete pros/cons/summary evidence.
 */
export function inferCategoryScoresFromReview(
  kite: Kite,
  review: StructuredReview,
): CategoryScores {
  const base = inferCategoryScoresFromSpecs(kite);
  const prosText = `${review.summary} ${review.pros.join(' ')} ${review.best_for}`;
  const consText = `${review.cons.join(' ')} ${review.not_for}`;

  // Global reviewer sentiment nudge relative to 4.15 baseline (clamped to +/-0.45)
  const ratingDelta = Math.max(-0.45, Math.min(0.45, (review.rating - 4.15) * 0.65));

  const next = { ...base };
  for (const rule of REVIEW_SIGNAL_RULES) {
    let delta = ratingDelta * 0.6;
    if (rule.positive.test(prosText)) delta += 0.45;
    if (rule.negative.test(consText)) delta -= 0.55;
    next[rule.category] = clampScore(base[rule.category] + delta);
  }
  return next;
}

export function findJasonMontrealVideoUrl(kite: Kite): string | null {
  for (const r of kite.reviews) {
    if (r.source !== 'youtube') continue;
    const hay = `${r.reviewer} ${r.channel} ${r.channel_url}`.toLowerCase();
    if (hay.includes('montreal')) return r.video_url;
  }
  return null;
}

/**
 * Resolves the canonical 7-category 1-10 scorecard for any kite in the catalog,
 * always preferring Jason Montreal's verified scorecard -> review-inferred -> spec-inferred.
 */
export function getKiteScorecard(kite: Kite): ResolvedKiteScorecard {
  const jasonVideoUrl = findJasonMontrealVideoUrl(kite);
  const sr = kite.structured_review;

  let scores: CategoryScores;
  let source: ScorecardSource;
  let sourceLabel: string;
  let sourceDetail: string;

  if (sr?.category_scores && sr.scorecard_source === 'jason-montreal') {
    scores = sr.category_scores;
    source = 'jason-montreal';
    sourceLabel = 'Jason Montreal Scorecard';
    sourceDetail = 'Calibrated directly from Jason Montreal\'s multi-category video review.';
  } else if (sr?.category_scores && sr.scorecard_source === 'review-inferred') {
    scores = sr.category_scores;
    source = 'review-inferred';
    sourceLabel = `Inferred from ${sr.sources.length} Review${sr.sources.length === 1 ? '' : 's'}`;
    sourceDetail = `Mapped onto Jason Montreal's 1-10 scale from ${sr.sources.join(', ')} plus kite geometry.`;
  } else if (sr) {
    scores = inferCategoryScoresFromReview(kite, sr);
    source = 'review-inferred';
    sourceLabel = `Inferred from ${sr.sources.length} Review${sr.sources.length === 1 ? '' : 's'}`;
    sourceDetail = `Mapped onto Jason Montreal's 1-10 scale from ${sr.sources.join(', ')} plus kite geometry.`;
  } else {
    scores = inferCategoryScoresFromSpecs(kite);
    source = 'spec-inferred';
    sourceLabel = 'Estimated from Specs';
    sourceDetail =
      'Estimated on the 1-10 category scale from kite geometry, canopy shape, struts, and material specs until video reviews are added.';
  }

  const bigAirAvg =
    Math.round(
      ((scores.boosting + scores.hangtime + scores.looping + scores.confidence) / 4) * 10,
    ) / 10;

  const allRoundAvg =
    Math.round(
      ((scores.low_end + scores.freeride + scores.wave_drift) / 3) * 10,
    ) / 10;

  return {
    scores,
    source,
    sourceLabel,
    sourceDetail,
    jasonVideoUrl,
    bigAirAvg,
    allRoundAvg,
  };
}
