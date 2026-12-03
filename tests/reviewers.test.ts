import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  channelHandle,
  reviewerForChannel,
  sourceIndependenceLabel,
  sourceIndependenceTier,
  sourceMixLabel,
  splitVideoRatings,
} from '../lib/reviewers';

test('channel handles resolve regardless of URL form or case', () => {
  assert.equal(channelHandle('https://youtube.com/@Kitemana'), '@kitemana');
  assert.equal(channelHandle('https://www.youtube.com/@jasonofmontreal/videos'), '@jasonofmontreal');
  assert.equal(reviewerForChannel('https://www.youtube.com/@REALWatersports')?.type, 'retailer');
  assert.equal(reviewerForChannel('https://www.youtube.com/@MACkiteboarding')?.name, 'MACkite');
  assert.equal(reviewerForChannel('https://www.youtube.com/@MACkiteboarding')?.type, 'retailer');
});

test('evidence label states the commercial mix instead of claiming independence', () => {
  assert.equal(sourceMixLabel(['Jason Montreal']), '1 independent source');
  assert.equal(sourceMixLabel(['Jason Montreal', 'Kitemana']), '1 independent + 1 retailer sources');
  assert.equal(sourceMixLabel(['Someone New']), '1 unverified source');
});

test('source independence tier and label classify independent, mixed, and shop-only sources', () => {
  assert.equal(sourceIndependenceTier(['Jason Montreal']), 'independent');
  assert.equal(sourceIndependenceLabel(['Jason Montreal']), 'Independent');
  assert.equal(sourceIndependenceTier(['MACkite', 'Kitemana']), 'shop-only');
  assert.equal(sourceIndependenceLabel(['MACkite', 'Kitemana']), 'Shop only');
  assert.equal(sourceIndependenceTier(['Jason Montreal', 'MACkite']), 'mixed');
  assert.equal(sourceIndependenceLabel(['Jason Montreal', 'MACkite']), 'Mixed sources');
});

test('splitVideoRatings computes separate averages for independent vs shop reviewers', () => {
  const split = splitVideoRatings([
    { reviewer: 'Jason Montreal', rating: 4.4 },
    { reviewer: 'MACkite', rating: 4.8 },
    { reviewer: 'Kitemana', rating: 4.6 },
    { reviewer: 'North Kiteboarding', rating: 5.0 },
  ]);
  assert.equal(split.independentAvg, 4.4);
  assert.equal(split.independentCount, 1);
  assert.equal(split.shopAvg, 4.7);
  assert.equal(split.shopCount, 2);
});

test('every channel in data/review-sources.json is registered in lib/reviewers.ts', () => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'data', 'review-sources.json'), 'utf-8');
  const sources = JSON.parse(raw) as Array<{ reviewer: string; channel_url: string }>;
  assert.ok(sources.length >= 5, 'expected at least 5 review sources configured');
  for (const src of sources) {
    const known = reviewerForChannel(src.channel_url);
    assert.ok(known, `missing reviewer registration for ${src.channel_url}`);
    assert.equal(known.name, src.reviewer);
  }
});
