import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getAllKites } from '@/lib/getKites';
import {
  getAllUsedDeals,
  getDealsFeedSources,
  getDealsFeedUpdatedAt,
} from '@/lib/getUsedDeals';
import { SITE_URL, primaryDisciplineForKite } from '@/lib/seo';
import DealsContent, { type EnrichedUsedDeal } from './DealsContent';

export const metadata: Metadata = {
  title: 'Used Kite Deals: Inspected Second-Hand Kites from Kite Shops',
  description:
    'Live used and demo kitesurfing kites from vetted shops, matched to catalog specs, bar compatibility, and labeled reviews. Filter by size, brand, discipline, and savings off retail.',
  alternates: { canonical: `${SITE_URL}/deals` },
};

export default async function DealsPage() {
  const kites = await getAllKites();
  const bySlug = new Map(kites.map((k) => [k.slug, k]));
  const rawDeals = getAllUsedDeals();
  const updatedAt = getDealsFeedUpdatedAt();
  const sources = getDealsFeedSources();

  const deals: EnrichedUsedDeal[] = rawDeals
    .map((deal) => {
      const kite = bySlug.get(deal.kite_slug);
      if (!kite) return null;
      const savingsPct =
        deal.currency === 'USD' && kite.price_new > deal.price
          ? Math.round(((kite.price_new - deal.price) / kite.price_new) * 100)
          : deal.compare_at_price && deal.compare_at_price > deal.price
          ? Math.round(((deal.compare_at_price - deal.price) / deal.compare_at_price) * 100)
          : null;

      return {
        ...deal,
        brand: kite.brand,
        model: kite.model,
        year: kite.year,
        price_new: kite.price_new,
        bar_type: kite.bar_type,
        aluula: kite.aluula,
        brainchild: kite.brainchild,
        primaryDiscipline: primaryDisciplineForKite(kite),
        reviewRating: kite.structured_review?.rating ?? null,
        reviewCount: kite.structured_review?.sources.length ?? 0,
        savingsPct,
      };
    })
    .filter((d): d is EnrichedUsedDeal => d !== null);

  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8">Loading used kite deals...</div>}>
      <DealsContent deals={deals} updatedAt={updatedAt} sources={sources} />
    </Suspense>
  );
}
