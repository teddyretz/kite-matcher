import { z } from 'zod';

/**
 * Used kite deal finder — pre-filtered marketplace search links (Phase 2a)
 * and schema for daily Shopify used-inventory deals (Phase 2b).
 *
 * Strictly decoupled from `lib/matcher.ts`: commercial / used-deal data
 * never influences kite fit scores or recommendations.
 */

export interface UsedMarketplaceLink {
  source: string;
  url: string;
  region: string;
  note: string;
  queryLabel: string;
}

export const UsedDealSchema = z.object({
  id: z.string(),
  kite_slug: z.string(),
  shop: z.string(),
  region: z.string(),
  title: z.string(),
  url: z.string().url(),
  price: z.number().positive(),
  currency: z.string().default('USD'),
  compare_at_price: z.number().positive().nullable().optional(),
  size_m: z.number().positive().nullable().optional(),
  condition: z.string().default('Used'),
  image: z.string().url().nullable().optional(),
  in_stock: z.boolean().default(true),
  fetched_at: z.string(),
});

export const UsedDealsFeedSchema = z.object({
  updated_at: z.string().nullable(),
  sources: z.array(z.string()),
  deals: z.array(UsedDealSchema),
});

export type UsedDeal = z.infer<typeof UsedDealSchema>;
export type UsedDealsFeed = z.infer<typeof UsedDealsFeedSchema>;

/**
 * Builds pre-filtered used kite search URLs for KiteSwap, Kitesurf Marketplace,
 * eBay Kitesurfing (category 114264, Pre-Owned), and REAL Watersports Used.
 *
 * Optionally appends a target kite size (e.g. `9m`) when the rider toggles
 * size-filtered search from the sizing guide.
 */
export function usedMarketplaceLinks(
  kite: { brand: string; model: string; year: number },
  sizeM?: number,
): UsedMarketplaceLink[] {
  const baseQuery = `${kite.brand} ${kite.model}`.trim();
  const sizedQuery = sizeM ? `${baseQuery} ${sizeM}m` : baseQuery;
  const encodedBase = encodeURIComponent(baseQuery);
  const encodedSized = encodeURIComponent(sizedQuery);
  const encodedRealUsed = encodeURIComponent(`USED ${sizedQuery}`);

  return [
    {
      source: 'KiteSwap',
      url: `https://shopkiteswap.com/browse?sport=kiteboarding&gear=kite&q=${encodedSized}`,
      region: 'US',
      note: 'Rider-to-rider · buyer protected',
      queryLabel: sizedQuery,
    },
    {
      source: 'Kitesurf Marketplace',
      url: `https://kitesurfmarketplace.com/?search=${encodedBase}`,
      region: 'Global',
      note: 'Second-hand rider classifieds',
      queryLabel: baseQuery,
    },
    {
      source: 'eBay Kitesurfing (Used)',
      url: `https://www.ebay.com/sch/114264/i.html?_nkw=${encodedSized}&LH_ItemCondition=3000`,
      region: 'Global',
      note: 'Kitesurfing category · pre-owned only',
      queryLabel: sizedQuery,
    },
    {
      source: 'REAL Watersports Used',
      url: `https://www.realwatersports.com/search?q=${encodedRealUsed}`,
      region: 'US',
      note: '15-point shop inspected used gear',
      queryLabel: `USED ${sizedQuery}`,
    },
  ];
}
