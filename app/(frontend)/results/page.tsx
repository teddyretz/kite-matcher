import type { Metadata } from 'next';
import { getActiveKites } from '@/lib/getKites';
import { getUsedDealSummaryBySlug } from '@/lib/getUsedDeals';
import ResultsContent from './ResultsContent';

export const metadata: Metadata = {
  title: 'Your Kite Matches',
  // Quiz results are per-user query-param permutations — keep them out of
  // the index but let crawlers follow links through to the kite pages.
  robots: { index: false, follow: true },
};

export default async function ResultsPage() {
  const kites = await getActiveKites();
  const usedDealSummaries = getUsedDealSummaryBySlug();

  return <ResultsContent kites={kites} usedDealSummaries={usedDealSummaries} />;
}
