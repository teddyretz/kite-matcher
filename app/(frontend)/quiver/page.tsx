import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getActiveKites } from '@/lib/getKites';
import { getAllUsedDeals } from '@/lib/getUsedDeals';
import { SITE_URL } from '@/lib/seo';
import QuiverBuilderClient from './QuiverBuilderClient';

export const metadata: Metadata = {
  title: 'Kite Quiver Builder: Mix Models, Check Bar Compatibility & Wind Overlap',
  description:
    'Plan a 2- or 3-kite quiver across any brand or model. Check High-Y vs. Low-V bar compatibility, wind-range overlap for your rider weight, and live used kites in stock.',
  alternates: { canonical: `${SITE_URL}/quiver` },
};

export default async function QuiverPage() {
  const kites = await getActiveKites();
  const usedDeals = getAllUsedDeals();

  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-4 py-8">Loading quiver builder...</div>}>
      <QuiverBuilderClient kites={kites} usedDeals={usedDeals} />
    </Suspense>
  );
}
