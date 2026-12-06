import Link from 'next/link';
import HomepageParallaxHero from '@/components/HomepageParallaxHero';
import { Card, Chip } from '@/components/HeroUIClient';
import { getActiveKites, getAllKites } from '@/lib/getKites';
import type { KiteSearchItem } from '@/lib/kiteSearch';
import { KITE_MATCHUPS } from '@/lib/matchups';
import {
  sourceIndependenceLabel,
  sourceIndependenceTier,
  type SourceIndependenceTier,
} from '@/lib/reviewers';
import { STYLE_ZONES, sortForListing, styleZoneForKite } from '@/lib/seo';
import type { Kite } from '@/lib/types';

const FEATURED_MATCHUP_SLUGS = [
  'duotone-evo-sls-vs-north-reach',
  'north-orbit-vs-duotone-rebel-dlab',
  'north-orbit-vs-core-xr-pro-2',
  'duotone-evo-dlab-vs-duotone-evo-sls',
  'duotone-neo-sls-vs-north-carve',
  'flysurfer-soul-3-vs-flysurfer-sonic-5',
] as const;

const STYLE_ORDER = ['freeride', 'big-air', 'surf', 'foil', 'freestyle'] as const;

function tierColor(tier: SourceIndependenceTier): 'success' | 'accent' | 'warning' | 'default' {
  if (tier === 'independent') return 'success';
  if (tier === 'mixed') return 'accent';
  if (tier === 'shop-only') return 'warning';
  return 'default';
}

function tierRank(tier: SourceIndependenceTier): number {
  if (tier === 'independent') return 3;
  if (tier === 'mixed') return 2;
  if (tier === 'shop-only') return 1;
  return 0;
}

function barShortLabel(barType: Kite['bar_type']): string {
  if (barType === 'high-y') return 'High-Y';
  if (barType === 'low-v') return 'Low-V';
  return 'High-Y / Low-V';
}

function pickTopReviewedKites(kites: Kite[], limit: number): Kite[] {
  const reviewed = kites
    .filter((k) => Boolean(k.structured_review))
    .sort((a, b) => {
      const tierA = tierRank(sourceIndependenceTier(a.structured_review?.sources ?? []));
      const tierB = tierRank(sourceIndependenceTier(b.structured_review?.sources ?? []));
      if (tierB !== tierA) return tierB - tierA;

      const ratingA = a.structured_review?.rating ?? 0;
      const ratingB = b.structured_review?.rating ?? 0;
      if (ratingB !== ratingA) return ratingB - ratingA;

      const sourcesA = a.structured_review?.sources.length ?? 0;
      const sourcesB = b.structured_review?.sources.length ?? 0;
      if (sourcesB !== sourcesA) return sourcesB - sourcesA;

      return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`);
    });

  const picked: Kite[] = [];
  const seenBrands = new Set<string>();
  for (const kite of reviewed) {
    if (seenBrands.has(kite.brand)) continue;
    picked.push(kite);
    seenBrands.add(kite.brand);
    if (picked.length >= limit) break;
  }

  if (picked.length < limit) {
    const pickedSlugs = new Set(picked.map((k) => k.slug));
    for (const kite of reviewed) {
      if (pickedSlugs.has(kite.slug)) continue;
      picked.push(kite);
      if (picked.length >= limit) break;
    }
  }

  return picked;
}

export default async function Home() {
  const [kites, allKites] = await Promise.all([getActiveKites(), getAllKites()]);
  const brandCount = new Set(kites.map((k) => k.brand)).size;
  const reviewedCount = kites.filter((k) => Boolean(k.structured_review)).length;
  const bySlug = new Map(allKites.map((k) => [k.slug, k]));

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

  const featuredMatchups = FEATURED_MATCHUP_SLUGS.map((slug) =>
    KITE_MATCHUPS.find((m) => m.slug === slug),
  )
    .filter((m): m is (typeof KITE_MATCHUPS)[number] => Boolean(m))
    .map((m) => ({
      ...m,
      a: bySlug.get(m.kiteA),
      b: bySlug.get(m.kiteB),
    }))
    .filter((m): m is typeof m & { a: Kite; b: Kite } => Boolean(m.a && m.b));

  const topReviewed = pickTopReviewedKites(kites, 6);

  const styleCards = STYLE_ORDER.map((slug) => STYLE_ZONES.find((z) => z.slug === slug))
    .filter((z): z is (typeof STYLE_ZONES)[number] => Boolean(z))
    .map((zone) => {
      const zoneKites = sortForListing(
        kites.filter((k) => styleZoneForKite(k).slug === zone.slug),
      );
      const zoneReviewed = zoneKites.filter((k) => Boolean(k.structured_review)).length;
      const examples = zoneKites.slice(0, 2).map((k) => `${k.brand} ${k.model}`);
      return {
        zone,
        count: zoneKites.length,
        reviewed: zoneReviewed,
        examples,
      };
    });

  return (
    <>
      <HomepageParallaxHero
        kites={kites}
        searchItems={searchItems}
        brandCount={brandCount}
        reviewedCount={reviewedCount}
      />

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {/* Core workflow shortcuts */}
        <section aria-label="Kite planning tools">
          <div className="grid gap-3.5 sm:grid-cols-3">
            <Link href="/compare" className="group block">
              <Card className="h-full border border-border p-5 transition-colors group-hover:border-accent">
                <p className="text-sm font-bold text-foreground group-hover:text-accent">
                  Compare side by side →
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Stack up to 3 kites with differences-only spec filtering and scorecard breakdowns.
                </p>
              </Card>
            </Link>
            <Link href="/quiver" className="group block">
              <Card className="h-full border border-border p-5 transition-colors group-hover:border-accent">
                <p className="text-sm font-bold text-foreground group-hover:text-accent">
                  Mixed quiver builder →
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  Check wind-range overlap, size gaps, and High-Y vs Low-V bar compatibility.
                </p>
              </Card>
            </Link>
            <Link href="/deals" className="group block">
              <Card className="h-full border border-border p-5 transition-colors group-hover:border-accent">
                <p className="text-sm font-bold text-foreground group-hover:text-accent">
                  Live used kite deals →
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  In-stock secondhand inventory across 6 kite shops, zero ranking bias.
                </p>
              </Card>
            </Link>
          </div>
        </section>

        {/* Popular Head-to-Head Matchups */}
        {featuredMatchups.length > 0 && (
          <section aria-labelledby="popular-matchups-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="popular-matchups-heading"
                  className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  Popular head-to-head matchups
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Direct spec, bar system, and review comparisons on the kites riders cross-shop most.
                </p>
              </div>
              <Link
                href="/compare"
                className="text-sm font-semibold text-accent hover:underline"
              >
                All {KITE_MATCHUPS.length} matchups →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredMatchups.map((matchup) => {
                const ratingA = matchup.a.structured_review?.rating;
                const ratingB = matchup.b.structured_review?.rating;
                return (
                  <Link
                    key={matchup.slug}
                    href={`/compare/${matchup.slug}`}
                    className="group block"
                  >
                    <Card className="flex h-full flex-col justify-between border border-border p-5 transition-colors group-hover:border-accent">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Chip
                            size="sm"
                            variant="soft"
                            color="accent"
                            className="rounded-full text-[10px] font-semibold"
                          >
                            {matchup.category}
                          </Chip>
                          {ratingA !== undefined && ratingB !== undefined && (
                            <span className="font-mono text-[11px] font-semibold tabular-nums text-muted">
                              ★ {ratingA.toFixed(1)} vs ★ {ratingB.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-base font-bold tracking-tight text-foreground group-hover:text-accent">
                          {matchup.a.brand} {matchup.a.model}{' '}
                          <span className="font-normal text-muted">vs</span>{' '}
                          {matchup.b.brand} {matchup.b.model}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted">
                          {matchup.angle}
                        </p>
                      </div>
                      <p className="mt-4 text-xs font-semibold text-accent">
                        Compare specs &amp; reviews →
                      </p>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Top Independently Reviewed Kites */}
        {topReviewed.length > 0 && (
          <section aria-labelledby="top-reviewed-heading">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="top-reviewed-heading"
                  className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
                >
                  Top independently reviewed kites
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Every review source is labeled by commercial tie so you can separate independent tests from shop reviews.
                </p>
              </div>
              <Link
                href="/kites"
                className="text-sm font-semibold text-accent hover:underline"
              >
                Browse all {kites.length} kites →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topReviewed.map((kite) => {
                const review = kite.structured_review!;
                const sources = review.sources ?? [];
                const tier = sourceIndependenceTier(sources);
                const label = sourceIndependenceLabel(sources);
                const blurb = review.rec_blurb || review.best_for || kite.summary;

                return (
                  <Link
                    key={kite.slug}
                    href={`/kite/${kite.slug}`}
                    className="group block"
                  >
                    <Card className="flex h-full flex-col justify-between border border-border p-5 transition-colors group-hover:border-accent">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-muted">
                              {kite.brand} · {kite.year}
                            </p>
                            <h3 className="truncate text-base font-bold tracking-tight text-foreground group-hover:text-accent">
                              {kite.model}
                            </h3>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-mono text-sm font-bold tabular-nums text-sand">
                              ★ {review.rating.toFixed(1)}
                            </p>
                            <p className="text-[10px] tabular-nums text-muted">
                              {sources.length} {sources.length === 1 ? 'source' : 'sources'}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <Chip
                            size="sm"
                            variant="soft"
                            color={tierColor(tier)}
                            className="rounded-full text-[10px] font-semibold"
                          >
                            {label}
                          </Chip>
                          {kite.aluula && (
                            <Chip
                              size="sm"
                              variant="soft"
                              color="accent"
                              className="rounded-full text-[10px] font-semibold"
                            >
                              Aluula
                            </Chip>
                          )}
                          {kite.brainchild && (
                            <Chip
                              size="sm"
                              variant="soft"
                              color="accent"
                              className="rounded-full text-[10px] font-semibold"
                            >
                              Brainchild
                            </Chip>
                          )}
                        </div>

                        <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted">
                          {blurb}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 font-mono text-[11px] tabular-nums text-muted">
                        <span>
                          {kite.strut_count === 0 ? '0-strut' : `${kite.strut_count}-strut`} ·{' '}
                          {barShortLabel(kite.bar_type)} · {kite.wind_range_low}-{kite.wind_range_high}kt
                        </span>
                        <span className="font-sans font-semibold text-accent">Specs →</span>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Browse by Riding Style */}
        <section aria-labelledby="browse-style-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2
                id="browse-style-heading"
                className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                Explore by riding style
              </h2>
              <p className="mt-1 text-sm text-muted">
                Jump straight into ranked indexes grouped by primary discipline.
              </p>
            </div>
            <Link
              href="/kites"
              className="text-sm font-semibold text-accent hover:underline"
            >
              Full kite index →
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            {styleCards.map(({ zone, count, reviewed, examples }) => (
              <Link
                key={zone.slug}
                href={`/kites/${zone.slug}`}
                className="group block"
              >
                <Card className="flex h-full flex-col justify-between border border-border p-4 transition-colors group-hover:border-accent">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-bold text-foreground group-hover:text-accent">
                        {zone.label}
                      </h3>
                      <span className="font-mono text-xs font-semibold tabular-nums text-muted">
                        {count}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted">
                      {zone.blurb}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-border pt-2.5">
                    {examples.length > 0 && (
                      <p className="truncate text-[11px] text-muted">
                        {examples.join(', ')}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] font-semibold text-accent">
                      {reviewed} reviewed →
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
