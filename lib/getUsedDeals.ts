import fs from 'fs';
import path from 'path';
import { UsedDealsFeedSchema, type UsedDeal, type UsedDealsFeed } from './usedDeals';

const DEALS_FILE = path.join(process.cwd(), 'data', 'deals.json');

let cache: UsedDealsFeed | null = null;

function loadDealsFeed(): UsedDealsFeed {
  if (cache !== null) return cache;
  if (!fs.existsSync(DEALS_FILE)) {
    cache = { updated_at: null, sources: [], deals: [] };
    return cache;
  }
  try {
    const raw = fs.readFileSync(DEALS_FILE, 'utf-8');
    cache = UsedDealsFeedSchema.parse(JSON.parse(raw));
  } catch {
    cache = { updated_at: null, sources: [], deals: [] };
  }
  return cache;
}

export function getAllUsedDeals(): UsedDeal[] {
  return loadDealsFeed().deals.filter((d) => d.in_stock);
}

export function getUsedDealsForSlug(slug: string): UsedDeal[] {
  return getAllUsedDeals()
    .filter((d) => d.kite_slug === slug)
    .sort((a, b) => a.price - b.price);
}

export function getDealsFeedUpdatedAt(): string | null {
  return loadDealsFeed().updated_at;
}

export function getDealsFeedSources(): string[] {
  return loadDealsFeed().sources;
}
