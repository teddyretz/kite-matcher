import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { brandCollectionJsonLd, kiteFaqJsonLd, kiteJsonLd } from '../lib/seo';
import { KiteSchema } from '../lib/schema';
import type { Kite } from '../lib/types';

function loadKite(slug: string): Kite {
  const raw = fs.readFileSync(path.join(process.cwd(), 'data', 'kites', `${slug}.json`), 'utf-8');
  return KiteSchema.parse(JSON.parse(raw)) as Kite;
}

test('kiteJsonLd emits Product with category, AggregateOffer when USD used deals exist, and aggregateRating when reviewed', () => {
  const kite = loadKite('duotone-evo-sls-2026');
  const ld = kiteJsonLd(kite, { count: 3, minPrice: 1099, currency: 'USD' });

  assert.equal(ld['@type'], 'Product');
  assert.equal(ld.category, 'Kitesurfing Kite');
  assert.equal((ld.offers as Record<string, unknown>)['@type'], 'AggregateOffer');
  assert.equal((ld.offers as Record<string, unknown>).lowPrice, 1099);
  assert.equal((ld.offers as Record<string, unknown>).highPrice, kite.price_new);
  assert.ok(ld.aggregateRating, 'reviewed kite should include aggregateRating');
});

test('kiteFaqJsonLd generates 4 factual FAQ entries with zero em dashes', () => {
  const kite = loadKite('north-orbit-2026');
  const faq = kiteFaqJsonLd(kite);

  assert.equal(faq['@type'], 'FAQPage');
  const entities = faq.mainEntity as Array<{ name: string; acceptedAnswer: { text: string } }>;
  assert.equal(entities.length, 4);
  for (const item of entities) {
    assert.ok(!item.name.includes('—'));
    assert.ok(!item.acceptedAnswer.text.includes('—'));
  }
});

test('brandCollectionJsonLd wraps ItemList inside CollectionPage', () => {
  const k1 = loadKite('duotone-evo-sls-2026');
  const k2 = loadKite('duotone-rebel-dlab-2026');
  const ld = brandCollectionJsonLd('Duotone', 'https://findmykite.com/brand/duotone', [k1, k2]);

  assert.equal(ld['@type'], 'CollectionPage');
  assert.equal((ld.mainEntity as Record<string, unknown>)['@type'], 'ItemList');
  assert.equal((ld.mainEntity as Record<string, unknown>).numberOfItems, 2);
});
