import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { KITE_MATCHUPS } from '../lib/matchups';

test('every head-to-head matchup maps to two distinct existing catalog kites with no em dashes', () => {
  const catalogSlugs = new Set(
    fs
      .readdirSync(path.join(process.cwd(), 'data', 'kites'))
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, '')),
  );

  const seenSlugs = new Set<string>();
  assert.ok(KITE_MATCHUPS.length >= 15, 'should have curated head-to-head matchups');

  for (const m of KITE_MATCHUPS) {
    assert.ok(!seenSlugs.has(m.slug), `duplicate matchup slug "${m.slug}"`);
    seenSlugs.add(m.slug);

    assert.ok(catalogSlugs.has(m.kiteA), `matchup "${m.slug}" kiteA "${m.kiteA}" does not exist`);
    assert.ok(catalogSlugs.has(m.kiteB), `matchup "${m.slug}" kiteB "${m.kiteB}" does not exist`);
    assert.notEqual(m.kiteA, m.kiteB, `matchup "${m.slug}" compares a kite to itself`);
    assert.ok(!m.angle.includes('—'), `matchup "${m.slug}" angle must not contain an em dash`);
  }
});
