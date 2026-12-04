import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  getKiteScorecard,
  inferCategoryScoresFromSpecs,
  SCORECARD_CATEGORIES,
} from '../lib/scorecard';
import type { Kite } from '../lib/types';

const DATA_DIR = path.resolve(__dirname, '..', 'data', 'kites');

function loadKites(): Kite[] {
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8')) as Kite);
}

const allKites = loadKites();
const bySlug = new Map(allKites.map((k) => [k.slug, k]));

test('all 20 Jason Montreal reviewed kites carry jason-montreal scorecard provenance', () => {
  const jasonKites = allKites.filter((k) =>
    k.reviews.some(
      (r) =>
        r.source === 'youtube' &&
        `${r.channel} ${r.reviewer}`.toLowerCase().includes('montreal'),
    ),
  );
  assert.ok(jasonKites.length >= 20, `Expected >= 20 Jason Montreal kites, got ${jasonKites.length}`);

  for (const k of jasonKites) {
    const sc = getKiteScorecard(k);
    assert.equal(sc.source, 'jason-montreal', `${k.slug} should resolve to jason-montreal`);
    assert.ok(sc.jasonVideoUrl, `${k.slug} should link to Jason Montreal's video`);
    for (const cat of SCORECARD_CATEGORIES) {
      const v = sc.scores[cat.key];
      assert.ok(v >= 1 && v <= 10, `${k.slug}.${cat.key} out of bounds: ${v}`);
    }
  }
});

test('every kite in the catalog resolves a valid 7-category 1-10 scorecard across all 3 provenance tiers', () => {
  const counts = { 'jason-montreal': 0, 'review-inferred': 0, 'spec-inferred': 0 };
  for (const k of allKites) {
    const sc = getKiteScorecard(k);
    counts[sc.source]++;
    for (const cat of SCORECARD_CATEGORIES) {
      const v = sc.scores[cat.key];
      assert.ok(v >= 3 && v <= 9.8, `${k.slug}.${cat.key} out of expected bounds: ${v}`);
    }
  }
  assert.ok(counts['jason-montreal'] >= 20);
  assert.ok(counts['review-inferred'] >= 20);
  assert.ok(counts['spec-inferred'] >= 30);
});

test('Jason Montreal benchmarks preserve clear real-world differentiation across categories', () => {
  const nxt = getKiteScorecard(bySlug.get('slingshot-code-nxt-2026')!);
  const pace = getKiteScorecard(bySlug.get('core-pace-pro-2025')!);
  const evoDlab = getKiteScorecard(bySlug.get('duotone-evo-dlab-2026')!);
  const sonic = getKiteScorecard(bySlug.get('flysurfer-sonic-5-2026')!);
  const bandit = getKiteScorecard(bySlug.get('f-one-bandit-brainchild-2026')!);

  // Code NXT dominates confidence vs demanding Core Pace Pro
  assert.ok(nxt.scores.confidence - pace.scores.confidence >= 3.5);
  // Evo D/LAB beats Bandit on raw boosting & hangtime
  assert.ok(evoDlab.scores.boosting > bandit.scores.boosting);
  assert.ok(evoDlab.scores.hangtime > bandit.scores.hangtime);
  // Bandit beats Evo D/LAB on looping & wave/drift
  assert.ok(bandit.scores.looping > evoDlab.scores.looping);
  assert.ok(bandit.scores.wave_drift > evoDlab.scores.wave_drift);
  // Foil kite Sonic 5 leads low-end & hangtime while scoring low on looping & wave drift
  assert.ok(sonic.scores.hangtime >= 9.5);
  assert.ok(sonic.scores.low_end >= 9.5);
  assert.ok(sonic.scores.looping < 6.0);
});

test('spec-inferred model separates wave kites from 5-strut big-air kites cleanly', () => {
  const neo = bySlug.get('duotone-neo-sls-2026')!;
  const switchblade = bySlug.get('cabrinha-switchblade-2025')!;
  const neoSpecs = inferCategoryScoresFromSpecs(neo);
  const sbSpecs = inferCategoryScoresFromSpecs(switchblade);

  assert.ok(
    neoSpecs.wave_drift > sbSpecs.wave_drift + 3.0,
    `Expected Neo wave_drift (${neoSpecs.wave_drift}) >> Switchblade (${sbSpecs.wave_drift})`,
  );
  assert.ok(
    sbSpecs.boosting > neoSpecs.boosting + 2.0,
    `Expected Switchblade boosting (${sbSpecs.boosting}) >> Neo (${neoSpecs.boosting})`,
  );
});

test('catalog-wide category spread is meaningfully differentiated (at least 3.5 points per category)', () => {
  for (const cat of SCORECARD_CATEGORIES) {
    const vals = allKites.map((k) => getKiteScorecard(k).scores[cat.key]);
    const spread = Math.max(...vals) - Math.min(...vals);
    assert.ok(spread >= 3.5, `Expected spread >= 3.5 for ${cat.key}, got ${spread.toFixed(1)}`);
  }
});
