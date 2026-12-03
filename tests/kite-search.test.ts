import assert from 'node:assert/strict';
import test from 'node:test';
import { searchKites, type KiteSearchItem } from '../lib/kiteSearch';

const SAMPLE: KiteSearchItem[] = [
  {
    slug: 'duotone-evo-dlab-2026',
    brand: 'Duotone',
    model: 'Evo D/LAB',
    year: 2026,
    rating: 4.7,
    sourceCount: 2,
    independenceLabel: 'Mixed sources',
    independenceTier: 'mixed',
  },
  {
    slug: 'duotone-evo-sls-2026',
    brand: 'Duotone',
    model: 'Evo SLS',
    year: 2026,
    rating: 4.5,
    sourceCount: 1,
    independenceLabel: 'Independent',
    independenceTier: 'independent',
  },
  {
    slug: 'north-orbit-2026',
    brand: 'North',
    model: 'Orbit',
    year: 2026,
    rating: 4.6,
    sourceCount: 3,
    independenceLabel: 'Shop only',
    independenceTier: 'shop-only',
  },
  {
    slug: 'north-orbit-2025',
    brand: 'North',
    model: 'Orbit',
    year: 2025,
    rating: null,
    sourceCount: 0,
    independenceLabel: null,
    independenceTier: null,
  },
  {
    slug: 'f-one-bandit-brainchild-2026',
    brand: 'F-One',
    model: 'Bandit Brainchild',
    year: 2026,
    rating: 4.6,
    sourceCount: 2,
    independenceLabel: 'Mixed sources',
    independenceTier: 'mixed',
  },
];

test('searchKites handles punctuation-free queries like dlab and fone', () => {
  const dlab = searchKites(SAMPLE, 'evo dlab');
  assert.equal(dlab.length, 1);
  assert.equal(dlab[0].slug, 'duotone-evo-dlab-2026');

  const fone = searchKites(SAMPLE, 'fone bandit');
  assert.equal(fone.length, 1);
  assert.equal(fone[0].slug, 'f-one-bandit-brainchild-2026');
});

test('searchKites ranks reviewed kites above unreviewed kites on equal model match', () => {
  const orbits = searchKites(SAMPLE, 'orbit');
  assert.equal(orbits.length, 2);
  assert.equal(orbits[0].slug, 'north-orbit-2026');
  assert.equal(orbits[1].slug, 'north-orbit-2025');
});

test('searchKites returns empty array for blank query', () => {
  assert.deepEqual(searchKites(SAMPLE, '   '), []);
});
