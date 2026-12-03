import fs from 'fs';
import path from 'path';
import { KiteSchema } from '../lib/schema';
import { inferCategoryScoresFromReview } from '../lib/scorecard';
import type { CategoryScores, Kite } from '../lib/types';

const DATA_DIR = path.resolve(__dirname, '..', 'data', 'kites');

/**
 * Multi-category 1-10 scorecards calibrated directly from Jason Montreal's
 * 20 reviewed kites (21 videos) in data/kites/*.json.
 * Anchored consistently across his 4 core Big Air categories (boosting, hangtime,
 * looping, confidence) plus 3 all-discipline categories (low_end, freeride, wave_drift).
 */
const JASON_MONTREAL_SCORECARDS: Record<string, CategoryScores> = {
  'slingshot-code-nxt-2026': {
    boosting: 9.3,
    hangtime: 9.4,
    looping: 9.2,
    confidence: 9.7,
    low_end: 9.3,
    freeride: 9.2,
    wave_drift: 7.6,
  },
  'duotone-evo-dlab-2026': {
    boosting: 9.6,
    hangtime: 9.6,
    looping: 8.1,
    confidence: 8.5,
    low_end: 9.4,
    freeride: 8.9,
    wave_drift: 7.4,
  },
  'duotone-rebel-dlab-2026': {
    boosting: 9.6,
    hangtime: 9.5,
    looping: 8.8,
    confidence: 8.2,
    low_end: 8.4,
    freeride: 8.0,
    wave_drift: 5.4,
  },
  'f-one-trigger-2026': {
    boosting: 8.8,
    hangtime: 8.6,
    looping: 9.4,
    confidence: 9.1,
    low_end: 8.2,
    freeride: 8.2,
    wave_drift: 6.8,
  },
  'harlem-peak-2025': {
    boosting: 9.2,
    hangtime: 9.0,
    looping: 8.9,
    confidence: 8.9,
    low_end: 7.8,
    freeride: 8.1,
    wave_drift: 5.8,
  },
  'flysurfer-era-2025': {
    boosting: 8.9,
    hangtime: 8.6,
    looping: 9.1,
    confidence: 8.8,
    low_end: 7.8,
    freeride: 8.2,
    wave_drift: 5.4,
  },
  'ozone-vortex-ultra-x-v2-2026': {
    boosting: 9.2,
    hangtime: 9.2,
    looping: 9.0,
    confidence: 8.3,
    low_end: 9.1,
    freeride: 8.6,
    wave_drift: 7.6,
  },
  'north-orbit-ultra-2027': {
    boosting: 9.1,
    hangtime: 8.5,
    looping: 9.3,
    confidence: 7.6,
    low_end: 6.9,
    freeride: 7.4,
    wave_drift: 5.0,
  },
  'f-one-bandit-brainchild-2026': {
    boosting: 8.0,
    hangtime: 7.9,
    looping: 9.2,
    confidence: 9.0,
    low_end: 8.5,
    freeride: 9.3,
    wave_drift: 8.6,
  },
  'harlem-thrive-2025': {
    boosting: 8.6,
    hangtime: 8.1,
    looping: 9.5,
    confidence: 8.6,
    low_end: 8.3,
    freeride: 8.7,
    wave_drift: 8.2,
  },
  'duotone-juice-dlab-2026': {
    boosting: 7.8,
    hangtime: 8.3,
    looping: 6.4,
    confidence: 9.0,
    low_end: 9.6,
    freeride: 8.8,
    wave_drift: 7.2,
  },
  'flysurfer-sonic-5-2026': {
    boosting: 9.4,
    hangtime: 9.8,
    looping: 5.4,
    confidence: 6.0,
    low_end: 9.8,
    freeride: 6.8,
    wave_drift: 4.0,
  },
  'ozone-reflex-v1-2026': {
    boosting: 8.3,
    hangtime: 8.4,
    looping: 8.0,
    confidence: 8.9,
    low_end: 8.2,
    freeride: 8.8,
    wave_drift: 7.5,
  },
  'slingshot-code-v2-2025': {
    boosting: 8.4,
    hangtime: 8.5,
    looping: 8.0,
    confidence: 8.1,
    low_end: 8.3,
    freeride: 8.6,
    wave_drift: 7.4,
  },
  'north-orbit-2025': {
    boosting: 8.3,
    hangtime: 8.0,
    looping: 8.8,
    confidence: 8.5,
    low_end: 6.8,
    freeride: 7.6,
    wave_drift: 5.2,
  },
  'ozone-edge-vt-2026': {
    boosting: 9.0,
    hangtime: 9.1,
    looping: 7.5,
    confidence: 7.4,
    low_end: 8.8,
    freeride: 7.4,
    wave_drift: 4.6,
  },
  'duotone-evo-sls-2026': {
    boosting: 8.6,
    hangtime: 8.5,
    looping: 7.4,
    confidence: 8.4,
    low_end: 8.6,
    freeride: 8.9,
    wave_drift: 7.4,
  },
  'cabrinha-moto-x-2025': {
    boosting: 8.6,
    hangtime: 8.7,
    looping: 8.7,
    confidence: 6.9,
    low_end: 8.5,
    freeride: 8.1,
    wave_drift: 7.7,
  },
  'reedin-hypermodel-2026': {
    boosting: 7.4,
    hangtime: 7.0,
    looping: 8.6,
    confidence: 8.8,
    low_end: 8.1,
    freeride: 8.8,
    wave_drift: 8.4,
  },
  'core-pace-pro-2025': {
    boosting: 8.4,
    hangtime: 7.0,
    looping: 9.1,
    confidence: 5.6,
    low_end: 6.2,
    freeride: 6.0,
    wave_drift: 5.2,
  },
};

function main() {
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).sort();
  let jasonCount = 0;
  let inferredCount = 0;

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file);
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    const kite = KiteSchema.parse(raw);

    if (!kite.structured_review) continue;

    const jasonScores = JASON_MONTREAL_SCORECARDS[kite.slug];
    if (jasonScores) {
      kite.structured_review = {
        ...kite.structured_review,
        category_scores: jasonScores,
        scorecard_source: 'jason-montreal',
      };
      jasonCount++;
    } else {
      const inferred = inferCategoryScoresFromReview(
        kite as unknown as Kite,
        kite.structured_review,
      );
      kite.structured_review = {
        ...kite.structured_review,
        category_scores: inferred,
        scorecard_source: 'review-inferred',
      };
      inferredCount++;
    }

    KiteSchema.parse(kite);
    fs.writeFileSync(filePath, JSON.stringify(kite, null, 2) + '\n');
  }

  console.log(
    `✓ Backfilled scorecards: ${jasonCount} Jason Montreal + ${inferredCount} review-inferred (${jasonCount + inferredCount} total reviewed kites)`,
  );
}

main();
