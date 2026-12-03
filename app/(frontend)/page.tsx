import AdvisorMatcher from '@/components/AdvisorMatcher';
import QuickKiteSearch from '@/components/QuickKiteSearch';
import { getActiveKites, getAllKites } from '@/lib/getKites';
import type { KiteSearchItem } from '@/lib/kiteSearch';
import { sourceIndependenceLabel, sourceIndependenceTier } from '@/lib/reviewers';
import Link from 'next/link';

export default async function Home() {
  const [kites, allKites] = await Promise.all([getActiveKites(), getAllKites()]);
  const brandCount = new Set(kites.map((k) => k.brand)).size;
  const reviewedCount = kites.filter((k) => Boolean(k.structured_review)).length;

  const searchItems: KiteSearchItem[] = allKites.map((k) => {
    const sources = k.structured_review?.sources ?? [];
    return {
      slug: k.slug,
      brand: k.brand,
      model: k.model,
      year: k.year,
      rating: k.structured_review ? k.structured_review.rating : null,
      sourceCount: sources.length,
      independenceLabel: sources.length > 0 ? sourceIndependenceLabel(sources) : null,
      independenceTier: sources.length > 0 ? sourceIndependenceTier(sources) : null,
    };
  });

  return (
    <div className="border-b border-gray-200">
      <div className="mx-auto grid max-w-7xl lg:grid-cols-[minmax(0,0.95fr)_minmax(440px,1.05fr)]">
        <div className="flex flex-col justify-between border-gray-200 px-4 py-8 sm:px-6 sm:py-12 lg:border-r lg:px-10">
          <div>
            <div className="space-y-5">
              <p className="text-xs font-semibold text-ocean">
                Independent kite index &amp; matcher
              </p>
              <h1 className="text-4xl font-bold tracking-tight text-slate sm:text-5xl leading-[1.06]">
                Specs, sizing, and honest reviews without the shop spin.
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-gray-600 sm:text-base">
                Pick your discipline, bar system, wind speed, and weight. Fit scores run strictly
                on kite geometry and specs. Reviews and shop links never touch the ranking.
              </p>
            </div>

            <QuickKiteSearch items={searchItems} />
          </div>

          <div className="mt-10 grid grid-cols-3 border border-gray-200 bg-card">
            <div className="border-r border-gray-200 p-4">
              <strong className="block font-mono text-2xl font-bold tabular-nums text-slate">
                {kites.length}
              </strong>
              <span className="text-xs text-gray-500">
                Active kites
              </span>
            </div>
            <div className="border-r border-gray-200 p-4">
              <strong className="block font-mono text-2xl font-bold tabular-nums text-slate">
                {brandCount}
              </strong>
              <span className="text-xs text-gray-500">
                Brands
              </span>
            </div>
            <Link
              href="/kites"
              className="group p-4 transition-colors hover:bg-ocean hover:text-white"
            >
              <strong className="block font-mono text-2xl font-bold tabular-nums">
                {reviewedCount}
              </strong>
              <span className="text-xs text-gray-500 group-hover:text-white">
                Reviewed →
              </span>
            </Link>
          </div>
        </div>

        <div className="bg-gray-50/70 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <AdvisorMatcher kites={kites} />
        </div>
      </div>
    </div>
  );
}
