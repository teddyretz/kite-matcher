import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getActiveKites } from '@/lib/getKites';
import { getUsedDealSummaryBySlug } from '@/lib/getUsedDeals';
import {
  SITE_URL,
  STYLE_ZONES,
  brandCollectionJsonLd,
  brandSlug,
  breadcrumbJsonLd,
  sortForListing,
  styleZoneForKite,
} from '@/lib/seo';
import KiteCard from '@/components/KiteCard';
import { Card, Chip } from '@/components/HeroUIClient';

export const dynamicParams = false;

export async function generateStaticParams() {
  const kites = await getActiveKites();
  const brands = [...new Set(kites.map((k) => brandSlug(k.brand)))];
  return brands.map((brand) => ({ brand }));
}

async function getBrandKites(param: string) {
  const kites = await getActiveKites();
  const matches = kites.filter((k) => brandSlug(k.brand) === param);
  return matches.length > 0 ? { name: matches[0].brand, kites: sortForListing(matches) } : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const { brand } = await params;
  const data = await getBrandKites(brand);
  if (!data) return { title: 'Brand not found', robots: { index: false } };

  const years = data.kites.map((k) => k.year);
  const title = `${data.name} Kites (${Math.min(...years)}-${Math.max(...years)}): Lineup, Bar Compatibility & Reviews`;
  const description = `Compare all ${data.kites.length} ${data.name} kites grouped by discipline: native bar system compatibility, specs, labeled review summaries, and live used deals.`;
  const url = `${SITE_URL}/brand/${brand}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'FindMyKite' },
  };
}

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const data = await getBrandKites(brand);
  if (!data) notFound();

  const { name, kites } = data;
  const usedDealSummaries = getUsedDealSummaryBySlug();
  const reviewed = kites.filter((k) => k.structured_review).length;
  const aluulaCount = kites.filter((k) => k.aluula).length;
  const brainchildCount = kites.filter((k) => k.brainchild).length;

  const highYCount = kites.filter((k) => k.bar_type === 'high-y').length;
  const lowVCount = kites.filter((k) => k.bar_type === 'low-v').length;
  const bothBarCount = kites.filter((k) => k.bar_type === 'both').length;

  let barSummary: string;
  let barBadge: string;
  if (highYCount === kites.length) {
    barBadge = 'High-Y';
    barSummary = `All ${kites.length} ${name} kites run on a High-Y split control bar.`;
  } else if (lowVCount === kites.length) {
    barBadge = 'Low-V';
    barSummary = `All ${kites.length} ${name} kites fly on a standard Low-V control bar.`;
  } else if (bothBarCount === kites.length) {
    barBadge = 'High-Y / Low-V';
    barSummary = `All ${kites.length} ${name} kites work with either High-Y or Low-V control bars.`;
  } else {
    const parts: string[] = [];
    if (highYCount > 0) parts.push(`${highYCount} High-Y`);
    if (lowVCount > 0) parts.push(`${lowVCount} Low-V`);
    if (bothBarCount > 0) parts.push(`${bothBarCount} High-Y/Low-V`);
    barBadge = 'Mixed bars';
    barSummary = `${name} splits bar geometry across its range: ${parts.join(', ')}.`;
  }

  const groupedByDiscipline = STYLE_ZONES.map((zone) => ({
    zone,
    kites: kites.filter((k) => styleZoneForKite(k).slug === zone.slug),
  })).filter((g) => g.kites.length > 0);

  const brandUrl = `${SITE_URL}/brand/${brand}`;
  const jsonLd = [
    brandCollectionJsonLd(name, brandUrl, kites),
    breadcrumbJsonLd([
      { name: 'Browse', url: `${SITE_URL}/kites` },
      { name, url: brandUrl },
    ]),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-5 font-mono text-xs text-muted">
        <Link href="/kites" className="hover:text-accent">Index</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">{name}</span>
      </nav>

      <div className="mb-8 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {name} kites
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            All {kites.length} active {name} models grouped by primary discipline.
            {reviewed > 0 && ` ${reviewed} have summaries from labeled video reviews.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/deals?brand=${encodeURIComponent(name)}`}
              className="button button--sm button--primary rounded-full px-4 font-semibold"
            >
              Used {name} deals →
            </Link>
            <Link
              href="/"
              className="button button--sm button--tertiary rounded-full px-4 font-semibold"
            >
              Match a {name} kite →
            </Link>
          </div>
        </div>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              Native bar system &amp; range
            </p>
            <Chip size="sm" variant="soft" color="accent" className="rounded-full font-semibold">
              {barBadge}
            </Chip>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-foreground/90">{barSummary}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {groupedByDiscipline.map(({ zone, kites: groupKites }) => (
              <a
                key={zone.slug}
                href={`#${zone.slug}`}
                className="rounded-full border border-border bg-surface-secondary px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
              >
                {zone.label} ({groupKites.length})
              </a>
            ))}
            {aluulaCount > 0 && (
              <Chip size="sm" variant="soft" color="accent" className="rounded-full text-[11px]">
                {aluulaCount} Aluula
              </Chip>
            )}
            {brainchildCount > 0 && (
              <Chip size="sm" variant="secondary" className="rounded-full text-[11px]">
                {brainchildCount} Brainchild
              </Chip>
            )}
          </div>
        </Card>
      </div>

      <div className="space-y-10">
        {groupedByDiscipline.map(({ zone, kites: groupKites }) => (
          <section key={zone.slug} id={zone.slug} className="scroll-mt-24">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-2.5">
              <div>
                <h2 className="text-xl font-bold text-foreground">
                  {name} {zone.label} kites
                </h2>
                <p className="mt-0.5 text-xs text-muted">{zone.blurb}</p>
              </div>
              <Link
                href={`/kites/${zone.slug}`}
                className="text-xs font-semibold text-accent hover:underline"
              >
                All {zone.label.toLowerCase()} kites →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {groupKites.map((kite) => (
                <KiteCard
                  key={kite.id}
                  kite={kite}
                  usedDealSummary={usedDealSummaries[kite.slug]}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
