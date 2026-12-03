import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { stripPrivateReviewContent, toKiteSummary } from '../lib/publicKites';
import type { Kite } from '../lib/types';

test('public review mapping removes full transcripts while preserving review evidence', () => {
  const reviews: Kite['reviews'] = [{
    source: 'youtube',
    reviewer: 'Reviewer',
    channel: 'Channel',
    channel_url: 'https://example.com/channel',
    video_id: 'video',
    video_title: 'Review',
    video_url: 'https://example.com/review',
    excerpt: 'Useful excerpt',
    verdict: 'Useful verdict',
    full_transcript: 'Private source material',
  }];

  const [review] = stripPrivateReviewContent(reviews);
  assert.equal(review.source, 'youtube');
  assert.equal('full_transcript' in review, false);
  assert.equal(review.excerpt, 'Useful excerpt');
});

test('compare summaries expose identity fields only', () => {
  const summary = toKiteSummary({
    slug: 'example', brand: 'Brand', model: 'Model', year: 2026,
  } as Kite);

  assert.deepEqual(summary, { slug: 'example', brand: 'Brand', model: 'Model', year: 2026 });
  assert.deepEqual(Object.keys(summary).sort(), ['brand', 'model', 'slug', 'year']);
});

test('kite summaries and synthesized reviews contain no em dashes', () => {
  const dir = path.join(process.cwd(), 'data', 'kites');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  for (const f of files) {
    const k = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')) as Kite;
    assert.ok(!k.summary.includes('—'), `${f}: summary contains em dash`);
    assert.ok(!k.best_for.includes('—'), `${f}: best_for contains em dash`);
    if (k.structured_review) {
      const sr = k.structured_review;
      assert.ok(!sr.summary.includes('—'), `${f}: structured_review.summary contains em dash`);
      assert.ok(!sr.best_for.includes('—'), `${f}: structured_review.best_for contains em dash`);
      assert.ok(!sr.not_for.includes('—'), `${f}: structured_review.not_for contains em dash`);
      assert.ok(!sr.rec_blurb.includes('—'), `${f}: structured_review.rec_blurb contains em dash`);
      for (const p of sr.pros) assert.ok(!p.includes('—'), `${f}: pro contains em dash`);
      for (const c of sr.cons) assert.ok(!c.includes('—'), `${f}: con contains em dash`);
    }
    for (const r of k.reviews) {
      if (r.summary) assert.ok(!r.summary.includes('—'), `${f}: review summary contains em dash`);
    }
  }
});
