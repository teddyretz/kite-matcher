import type { Metadata } from 'next';
import { getActiveKites } from '@/lib/getKites';
import { getUsedDealSummaryBySlug } from '@/lib/getUsedDeals';
import { SITE_URL, kiteListJsonLd } from '@/lib/seo';
import BrowseContent from './BrowseContent';

export const metadata: Metadata = {
  title: 'Browse All Kites: Filter by Style, Brand, Budget & Skill',
  description:
    'Browse every kitesurfing kite in our catalog. Filter by riding style, brand, skill level, construction, and budget, with labeled review summaries.',
  alternates: { canonical: `${SITE_URL}/kites` },
};

export default async function BrowsePage() {
  const kites = await getActiveKites();
  const usedDealSummaries = getUsedDealSummaryBySlug();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(kiteListJsonLd('Active Kitesurfing Kites', kites)),
        }}
      />
      <BrowseContent kites={kites} usedDealSummaries={usedDealSummaries} />
    </>
  );
}
