import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { UsedDealsFeedSchema, usedMarketplaceLinks } from '../lib/usedDeals';

test('usedMarketplaceLinks builds valid pre-filtered URLs for all 4 marketplaces', () => {
  const kite = { brand: 'North', model: 'Orbit', year: 2026 };
  const links = usedMarketplaceLinks(kite);

  assert.equal(links.length, 4);
  assert.deepEqual(
    links.map((l) => l.source),
    ['KiteSwap', 'Kitesurf Marketplace', 'eBay Kitesurfing (Used)', 'REAL Watersports Used'],
  );

  for (const link of links) {
    const parsed = new URL(link.url);
    assert.equal(parsed.protocol, 'https:');
  }

  const ebay = links.find((l) => l.source.includes('eBay'))!;
  assert.ok(ebay.url.includes('/114264/'), 'eBay link should target Kitesurfing Kites & Lines category');
  assert.ok(ebay.url.includes('LH_ItemCondition=3000'), 'eBay link should filter to Used condition');

  const real = links.find((l) => l.source.includes('REAL'))!;
  assert.ok(real.url.includes('USED%20North%20Orbit'), 'REAL link should prefix USED');
});

test('usedMarketplaceLinks appends size when size filter is enabled', () => {
  const links = usedMarketplaceLinks({ brand: 'Duotone', model: 'Evo SLS', year: 2026 }, 9);
  const kiteswap = links.find((l) => l.source === 'KiteSwap')!;
  const ebay = links.find((l) => l.source.includes('eBay'))!;
  assert.ok(kiteswap.url.includes('9m'));
  assert.ok(ebay.url.includes('9m'));
});

test('data/deals.json validates against UsedDealsFeedSchema and maps to real catalog slugs', () => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'data', 'deals.json'), 'utf-8');
  const parsed = UsedDealsFeedSchema.parse(JSON.parse(raw));
  assert.ok(Array.isArray(parsed.deals));

  const catalogSlugs = new Set(
    fs
      .readdirSync(path.join(process.cwd(), 'data', 'kites'))
      .filter((f) => f.endsWith('.json'))
      .map((f) => f.replace(/\.json$/, '')),
  );

  for (const deal of parsed.deals) {
    assert.ok(catalogSlugs.has(deal.kite_slug), `deal ${deal.id} references unknown kite slug "${deal.kite_slug}"`);
  }
});

test('lib/matcher.ts remains strictly decoupled from commercial and used-deal modules', () => {
  const matcherSrc = fs.readFileSync(path.join(process.cwd(), 'lib', 'matcher.ts'), 'utf-8');
  assert.ok(!matcherSrc.includes('usedDeals'), 'matcher.ts must not import usedDeals');
  assert.ok(!matcherSrc.includes('retailers'), 'matcher.ts must not import retailers');
  assert.ok(!matcherSrc.includes('buyLinks'), 'matcher.ts must not import buyLinks');
  assert.ok(!matcherSrc.includes('reviewers'), 'matcher.ts must not import reviewers');
});
