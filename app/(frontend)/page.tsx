import AdvisorMatcher from '@/components/AdvisorMatcher';
import HeroKiteVideo from '@/components/HeroKiteVideo';
import QuickKiteSearch from '@/components/QuickKiteSearch';
import { getActiveKites, getAllKites } from '@/lib/getKites';
import type { KiteSearchItem } from '@/lib/kiteSearch';
import { sourceIndependenceLabel, sourceIndependenceTier } from '@/lib/reviewers';
import { Card, Chip } from '@/components/HeroUIClient';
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
    <div className="border-b border-border">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(440px,1.05fr)] lg:gap-10 lg:px-8">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <div className="space-y-4">
              <Chip color="accent" variant="soft" size="sm">
                Independent kite index &amp; matcher
              </Chip>
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
                Specs, sizing, and honest reviews without the shop spin.
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-muted sm:text-base">
                Pick your discipline, bar system, wind speed, and weight. Fit scores run strictly
                on kite geometry and specs. Reviews and shop links never touch the ranking.
              </p>
            </div>

            <QuickKiteSearch items={searchItems} />
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_168px]">
            <HeroKiteVideo />

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-1">
              <Card className="flex flex-col justify-center border border-border p-4">
                <strong className="block font-mono text-2xl font-bold tabular-nums text-foreground">
                  {kites.length}
                </strong>
                <span className="text-xs text-muted">Active kites</span>
              </Card>
              <Card className="flex flex-col justify-center border border-border p-4">
                <strong className="block font-mono text-2xl font-bold tabular-nums text-foreground">
                  {brandCount}
                </strong>
                <span className="text-xs text-muted">Brands</span>
              </Card>
              <Link href="/kites" className="group block">
                <Card className="flex h-full flex-col justify-center border border-border p-4 transition-colors group-hover:border-accent group-hover:bg-accent-soft">
                  <strong className="block font-mono text-2xl font-bold tabular-nums text-foreground group-hover:text-accent-soft-foreground">
                    {reviewedCount}
                  </strong>
                  <span className="text-xs text-muted group-hover:text-accent-soft-foreground">
                    Reviewed →
                  </span>
                </Card>
              </Link>
            </div>
          </div>
        </div>

        <div>
          <AdvisorMatcher kites={kites} />
        </div>
      </div>
    </div>
  );
}
