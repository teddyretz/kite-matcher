import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllKites, getKiteBySlug } from '@/lib/getKites';
import { getUsedDealSummaryBySlug } from '@/lib/getUsedDeals';
import { KITE_MATCHUPS, getMatchupBySlug } from '@/lib/matchups';
import { SITE_URL, breadcrumbJsonLd, kiteListJsonLd } from '@/lib/seo';
import { sourceIndependenceLabel, sourceIndependenceTier, sourceMixLabel } from '@/lib/reviewers';
import type { DisciplineKey, Kite } from '@/lib/types';

export const dynamicParams = false;

const DISCIPLINE_ROWS: Array<{ key: DisciplineKey; label: string }> = [
  { key: 'freeride', label: 'Freeride' },
  { key: 'big_air', label: 'Big Air' },
  { key: 'wave', label: 'Wave' },
  { key: 'foil', label: 'Foil' },
  { key: 'freestyle', label: 'Freestyle' },
];

function barLabel(barType: Kite['bar_type']): string {
  if (barType === 'high-y') return 'High-Y';
  if (barType === 'low-v') return 'Low-V';
  return 'High-Y / Low-V';
}

function constructionLabel(k: Kite): string {
  if (k.aluula) return 'Aluula';
  if (k.brainchild) return 'Brainchild';
  return 'Dacron';
}

function currencySymbol(currency: string): string {
  if (currency === 'GBP') return '£';
  if (currency === 'EUR') return '€';
  return '$';
}

export function generateStaticParams() {
  return KITE_MATCHUPS.map((m) => ({ matchup: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ matchup: string }>;
}): Promise<Metadata> {
  const { matchup: slug } = await params;
  const matchup = getMatchupBySlug(slug);
  if (!matchup) return { title: 'Comparison not found', robots: { index: false } };

  const [a, b] = await Promise.all([
    getKiteBySlug(matchup.kiteA),
    getKiteBySlug(matchup.kiteB),
  ]);
  if (!a || !b) return { title: 'Comparison not found', robots: { index: false } };

  const nameA = `${a.brand} ${a.model}`;
  const nameB = `${b.brand} ${b.model}`;
  const title = `${nameA} vs ${nameB}: Specs, Reviews & Bar Compatibility`;
  const description = `Side-by-side comparison of the ${nameA} (${a.year}) and ${nameB} (${b.year}): discipline scores, wind range, bar system, labeled review verdicts, and used prices.`;
  const url = `${SITE_URL}/compare/${matchup.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: 'FindMyKite' },
  };
}

export default async function MatchupPage({
  params,
}: {
  params: Promise<{ matchup: string }>;
}) {
  const { matchup: slug } = await params;
  const matchup = getMatchupBySlug(slug);
  if (!matchup) notFound();

  const [a, b, allKites] = await Promise.all([
    getKiteBySlug(matchup.kiteA),
    getKiteBySlug(matchup.kiteB),
    getAllKites(),
  ]);
  if (!a || !b) notFound();

  const usedSummaries = getUsedDealSummaryBySlug();
  const bySlug = new Map(allKites.map((k) => [k.slug, k]));

  const nameA = `${a.brand} ${a.model}`;
  const nameB = `${b.brand} ${b.model}`;
  const priceDiff = Math.abs(a.price_new - b.price_new);
  const cheaperName = a.price_new < b.price_new ? nameA : nameB;

  const sameBar =
    a.bar_type === b.bar_type || a.bar_type === 'both' || b.bar_type === 'both';

  const specRows: Array<{ label: string; a: string; b: string }> = [
    { label: 'Model Year', a: String(a.year), b: String(b.year) },
    { label: 'Canopy Shape', a: a.canopy_shape.toUpperCase(), b: b.canopy_shape.toUpperCase() },
    { label: 'Aspect Ratio', a: a.aspect_ratio.replace('-', ' '), b: b.aspect_ratio.replace('-', ' ') },
    { label: 'Struts', a: a.strut_count === 0 ? 'Strutless' : String(a.strut_count), b: b.strut_count === 0 ? 'Strutless' : String(b.strut_count) },
    { label: 'Construction', a: constructionLabel(a), b: constructionLabel(b) },
    { label: 'Bar System', a: barLabel(a.bar_type), b: barLabel(b.bar_type) },
    { label: 'Bar Pressure', a: a.bar_pressure, b: b.bar_pressure },
    { label: 'Flying Style', a: a.flying_style.replace(/-/g, ' '), b: b.flying_style.replace(/-/g, ' ') },
    { label: 'Turning Speed', a: a.turning_speed, b: b.turning_speed },
    { label: 'Low-End Power', a: `${a.low_end_power}/10`, b: `${b.low_end_power}/10` },
    { label: 'Depower Range', a: `${a.depower_range}/10`, b: `${b.depower_range}/10` },
    { label: 'Relaunch', a: a.relaunch, b: b.relaunch },
    { label: 'Wind Range', a: `${a.wind_range_low}–${a.wind_range_high} kt`, b: `${b.wind_range_low}–${b.wind_range_high} kt` },
    { label: 'Available Sizes', a: `${a.sizes.join(', ')}m`, b: `${b.sizes.join(', ')}m` },
    { label: 'Retail Price', a: `$${a.price_new.toLocaleString()}`, b: `$${b.price_new.toLocaleString()}` },
  ];

  const relatedMatchups = KITE_MATCHUPS.filter(
    (m) =>
      m.slug !== matchup.slug &&
      (m.kiteA === a.slug ||
        m.kiteB === a.slug ||
        m.kiteA === b.slug ||
        m.kiteB === b.slug ||
        m.category === matchup.category),
  ).slice(0, 6);

  const jsonLd = [
    kiteListJsonLd(`${nameA} vs ${nameB}`, [a, b]),
    breadcrumbJsonLd([
      { name: 'Compare', url: `${SITE_URL}/compare` },
      { name: `${nameA} vs ${nameB}`, url: `${SITE_URL}/compare/${matchup.slug}` },
    ]),
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-5 font-mono text-xs text-gray-500">
        <Link href="/compare" className="hover:text-ocean">Compare</Link>
        <span className="mx-2">/</span>
        <span className="text-slate">{nameA} vs {nameB}</span>
      </nav>

      {/* Header */}
      <header className="mb-6 border border-gray-200 bg-card p-5 sm:p-6">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ocean">
          Head-to-head · {matchup.category}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate sm:text-3xl">
          {nameA} ({a.year}) vs {nameB} ({b.year})
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-gray-600">{matchup.angle}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/compare?kites=${a.slug},${b.slug}`}
            className="border border-ocean bg-ocean px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-ocean-dark"
          >
            Add a 3rd kite in Compare →
          </Link>
          <Link
            href={`/quiver?k=${a.slug}:12,${b.slug}:9`}
            className="border border-gray-300 bg-surface px-3.5 py-2 text-xs font-semibold text-slate transition-colors hover:border-ocean hover:text-ocean"
          >
            Test as a mixed quiver →
          </Link>
        </div>
      </header>

      {/* Quick Snapshot: Bar + Price + Used Stock */}
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className={`border p-4 bg-card ${sameBar ? 'border-emerald-300' : 'border-amber-400'}`}>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">
            Bar compatibility
          </p>
          <p className="mt-1 text-sm font-bold text-slate">
            {sameBar
              ? `Same bar system (${barLabel(a.bar_type === 'both' ? b.bar_type : a.bar_type)})`
              : `Different bars (${barLabel(a.bar_type)} vs ${barLabel(b.bar_type)})`}
          </p>
          <p className="mt-1 text-xs text-gray-600">
            {sameBar
              ? 'You can fly both kites on the same control bar if you mix them in a quiver.'
              : `${nameA} uses ${barLabel(a.bar_type)} and ${nameB} uses ${barLabel(b.bar_type)}. Mixing them requires two bars or a convertible split bar.`}
          </p>
        </div>

        <div className="border border-gray-200 bg-card p-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-500">
            Price &amp; used availability
          </p>
          <p className="mt-1 text-sm font-bold text-slate">
            {priceDiff === 0
              ? `Same retail price ($${a.price_new.toLocaleString()})`
              : `${cheaperName} costs $${priceDiff.toLocaleString()} less new`}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {[a, b].map((k) => {
              const used = usedSummaries[k.slug];
              return used ? (
                <Link
                  key={k.slug}
                  href={`/deals?q=${encodeURIComponent(`${k.brand} ${k.model}`)}`}
                  className="border border-emerald-200 bg-surface px-2 py-1 font-semibold text-emerald-700 hover:border-ocean hover:text-ocean"
                >
                  {k.model}: {used.count} used from {currencySymbol(used.currency)}
                  {Math.round(used.minPrice).toLocaleString()} →
                </Link>
              ) : (
                <Link
                  key={k.slug}
                  href={`/kite/${k.slug}`}
                  className="border border-gray-200 bg-surface px-2 py-1 text-gray-600 hover:border-ocean hover:text-ocean"
                >
                  {k.model}: ${k.price_new.toLocaleString()} new
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Discipline Scores Side-by-Side */}
      <section className="mb-6 border border-gray-200 bg-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate">Discipline scores</h2>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-slate">
              <span className="inline-block h-2.5 w-2.5 bg-ocean" /> {nameA}
            </span>
            <span className="flex items-center gap-1.5 font-semibold text-slate">
              <span className="inline-block h-2.5 w-2.5 bg-slate" /> {nameB}
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {DISCIPLINE_ROWS.map(({ key, label }) => {
            const scoreA = a.discipline_scores[key];
            const scoreB = b.discipline_scores[key];
            const diff = scoreA - scoreB;
            return (
              <div key={key}>
                <div className="mb-1 flex items-baseline justify-between text-xs">
                  <span className="font-semibold text-slate">{label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-gray-500">
                    {diff === 0
                      ? `Tied (${scoreA})`
                      : diff > 0
                        ? `${a.model} +${diff} (${scoreA} vs ${scoreB})`
                        : `${b.model} +${Math.abs(diff)} (${scoreB} vs ${scoreA})`}
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 w-full bg-gray-100">
                    <div className="h-full bg-ocean" style={{ width: `${scoreA}%` }} />
                  </div>
                  <div className="h-2 w-full bg-gray-100">
                    <div className="h-full bg-slate" style={{ width: `${scoreB}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Spec Table */}
      <section className="mb-6 overflow-x-auto border border-gray-200 bg-card">
        <table className="w-full min-w-[480px] border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="w-40 p-3 text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Specification
              </th>
              <th className="border-l border-gray-200 p-3 text-center">
                <Link href={`/kite/${a.slug}`} className="font-bold text-ocean hover:underline">
                  {nameA} ({a.year})
                </Link>
              </th>
              <th className="border-l border-gray-200 p-3 text-center">
                <Link href={`/kite/${b.slug}`} className="font-bold text-slate hover:underline">
                  {nameB} ({b.year})
                </Link>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {specRows.map((row) => {
              const differs = row.a !== row.b;
              return (
                <tr key={row.label} className={differs ? 'bg-surface/60' : ''}>
                  <td className="p-3 font-mono text-[11px] font-semibold text-gray-500">
                    {row.label}
                  </td>
                  <td
                    className={`border-l border-gray-100 p-3 text-center font-mono tabular-nums capitalize ${
                      differs ? 'font-semibold text-slate' : 'text-gray-600'
                    }`}
                  >
                    {row.a}
                  </td>
                  <td
                    className={`border-l border-gray-100 p-3 text-center font-mono tabular-nums capitalize ${
                      differs ? 'font-semibold text-slate' : 'text-gray-600'
                    }`}
                  >
                    {row.b}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Review Verdicts Side-by-Side */}
      <section className="mb-8 grid gap-4 md:grid-cols-2">
        {[a, b].map((kite) => {
          const sources = kite.structured_review?.sources ?? [];
          const tier = sourceIndependenceTier(sources);
          return (
            <div key={kite.slug} className="flex flex-col border border-gray-200 bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-ocean">
                    {kite.brand} · {kite.year}
                  </p>
                  <h2 className="text-lg font-bold text-slate">
                    <Link href={`/kite/${kite.slug}`} className="hover:text-ocean">
                      {kite.model}
                    </Link>
                  </h2>
                </div>
                {kite.structured_review && (
                  <div className="text-right font-mono">
                    <span className="text-xl font-bold tabular-nums text-slate">
                      {kite.structured_review.rating.toFixed(1)}
                    </span>
                    <span className="block text-[10px] text-gray-400">/ 5.0</span>
                  </div>
                )}
              </div>

              {kite.structured_review ? (
                <>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`border px-1.5 py-0.5 font-semibold ${
                        tier === 'independent'
                          ? 'border-emerald-300 text-emerald-700'
                          : tier === 'shop-only'
                            ? 'border-amber-300 text-amber-700'
                            : 'border-ocean/40 bg-ocean-light text-ocean'
                      }`}
                    >
                      {sourceIndependenceLabel(sources)}
                    </span>
                    <span className="text-gray-500">{sourceMixLabel(sources)}</span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-gray-600">
                    {kite.structured_review.rec_blurb}
                  </p>

                  <div className="mt-3 space-y-1.5 text-xs">
                    {kite.structured_review.pros.slice(0, 2).map((pro) => (
                      <p key={pro} className="text-gray-600">
                        <span className="font-bold text-ocean">+</span> {pro}
                      </p>
                    ))}
                    {kite.structured_review.cons.slice(0, 2).map((con) => (
                      <p key={con} className="text-gray-600">
                        <span className="font-bold text-sand">−</span> {con}
                      </p>
                    ))}
                  </div>
                </>
              ) : (
                <p className="mt-3 text-xs text-gray-500">
                  No synthesized video review yet for this model year. Best for: {kite.best_for}
                </p>
              )}

              <Link
                href={`/kite/${kite.slug}`}
                className="mt-auto pt-4 text-xs font-semibold text-ocean hover:underline"
              >
                Full {kite.model} specs &amp; reviews →
              </Link>
            </div>
          );
        })}
      </section>

      {/* Related Matchups */}
      {relatedMatchups.length > 0 && (
        <section className="border-t border-gray-200 pt-6">
          <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
            More head-to-head comparisons
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedMatchups.map((m) => {
              const ka = bySlug.get(m.kiteA);
              const kb = bySlug.get(m.kiteB);
              if (!ka || !kb) return null;
              return (
                <Link
                  key={m.slug}
                  href={`/compare/${m.slug}`}
                  className="border border-gray-200 bg-card p-3.5 transition-colors hover:border-ocean"
                >
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ocean">
                    {m.category}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate">
                    {ka.brand} {ka.model} vs {kb.brand} {kb.model}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
