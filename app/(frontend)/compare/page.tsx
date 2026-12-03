import type { Metadata } from 'next';
import { getAllKites } from '@/lib/getKites';
import { getUsedDealSummaryBySlug } from '@/lib/getUsedDeals';
import { SITE_URL } from '@/lib/seo';
import CompareContent from './CompareContent';

export const metadata: Metadata = {
  title: 'Compare Kites Side by Side: Specs, Reviews & Match Scores',
  description:
    'Put up to three kitesurfing kites side by side: full specs, review scores, wind ranges, and style placement, re-ranked against your riding preferences.',
  alternates: { canonical: `${SITE_URL}/compare` },
};

export default async function ComparePage() {
  const allKites = await getAllKites();
  const usedDealSummaries = getUsedDealSummaryBySlug();

  return <CompareContent allKites={allKites} usedDealSummaries={usedDealSummaries} />;
}
