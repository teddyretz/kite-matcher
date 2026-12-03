'use client';

import { useCallback, useMemo, useState } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { Alert, Button, Card, Chip, Label, Separator, Slider } from '@heroui/react';
import type { DisciplineKey, Kite, SkillLevel } from '@/lib/types';
import { displayFitScore, scoreKite } from '@/lib/matcher';
import { KITE_MATCHUPS } from '@/lib/matchups';
import { filtersToRiderProfile, useFilters } from '@/lib/useFilters';

const MAX_COMPARE = 3;

const DISCIPLINES: Array<{ value: DisciplineKey; label: string }> = [
  { value: 'freeride', label: 'Freeride' },
  { value: 'big_air', label: 'Big Air' },
  { value: 'wave', label: 'Wave' },
  { value: 'foil', label: 'Foil' },
  { value: 'freestyle', label: 'Freestyle' },
];

const LEVELS: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];

export default function CompareContent({ allKites }: { allKites: Kite[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { filters, setFilters } = useFilters();
  const [showOnlyDifferences, setShowOnlyDifferences] = useState(false);

  const slugs = (searchParams.get('kites') ?? '').split(',').filter(Boolean);
  const bySlug = useMemo(() => new Map(allKites.map((k) => [k.slug, k])), [allKites]);
  const kitesInCompare = useMemo(
    () => slugs.map((s) => bySlug.get(s)).filter((k): k is Kite => Boolean(k)),
    [slugs, bySlug],
  );
  const missing = slugs.filter((s) => !bySlug.has(s));

  const profile = useMemo(() => filtersToRiderProfile(filters), [filters]);

  const orderedKites = useMemo(() => {
    return kitesInCompare
      .map((kite) => ({ kite, score: scoreKite(kite, profile) }))
      .sort((a, b) => b.score - a.score);
  }, [kitesInCompare, profile]);

  const updateKites = useCallback(
    (newSlugs: string[]) => {
      const params = new URLSearchParams(searchParams.toString());
      if (newSlugs.length > 0) params.set('kites', newSlugs.join(','));
      else params.delete('kites');
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, router, pathname],
  );

  const addKite = (slug: string) => {
    if (!slug || slugs.includes(slug) || slugs.length >= MAX_COMPARE) return;
    track('kite_added_to_compare', { slug, source: 'compare_page' });
    updateKites([...slugs, slug]);
  };
  const removeKite = (slug: string) => updateKites(slugs.filter((s) => s !== slug));

  const available = useMemo(() => {
    return allKites
      .filter((k) => !slugs.includes(k.slug))
      .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`));
  }, [allKites, slugs]);

  const availableByBrand = useMemo(() => {
    const groups: Record<string, Kite[]> = {};
    for (const k of available) (groups[k.brand] ??= []).push(k);
    return groups;
  }, [available]);

  const Header = (
    <Card className="mb-6 space-y-4 p-5">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <p className="mb-2 text-xs font-semibold text-muted">Score for discipline</p>
          <div className="flex flex-wrap gap-1.5">
            {DISCIPLINES.map((d) => (
              <Button
                key={d.value}
                size="sm"
                variant={filters.discipline === d.value ? 'primary' : 'tertiary'}
                aria-pressed={filters.discipline === d.value}
                onPress={() => setFilters({ discipline: d.value })}
                className="rounded-xl px-2.5 text-xs font-semibold"
              >
                {d.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-muted">Skill level</p>
          <div className="grid grid-cols-3 gap-1.5">
            {LEVELS.map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={filters.level === lvl ? 'primary' : 'tertiary'}
                aria-pressed={filters.level === lvl}
                onPress={() => setFilters({ level: lvl })}
                className="rounded-xl px-2 text-xs font-semibold capitalize"
              >
                {lvl}
              </Button>
            ))}
          </div>
        </div>

        <Slider
          minValue={10}
          maxValue={35}
          step={1}
          value={filters.windKnots}
          onChange={(v) => setFilters({ windKnots: Array.isArray(v) ? v[0] : v })}
          className="w-full"
        >
          <div className="mb-1 flex items-baseline justify-between">
            <Label className="text-xs font-semibold text-muted">Typical wind</Label>
            <Slider.Output className="font-mono text-xs font-bold tabular-nums text-accent">
              {() => `${filters.windKnots} kt`}
            </Slider.Output>
          </div>
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
            <span>10 kt</span>
            <span>35 kt</span>
          </div>
        </Slider>
      </div>

      <Separator />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="shrink-0 text-xs font-semibold text-muted">Add kite</label>
        <select
          className="min-h-10 flex-1 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-sm text-foreground disabled:opacity-50"
          value=""
          disabled={slugs.length >= MAX_COMPARE}
          onChange={(e) => {
            if (e.target.value) {
              addKite(e.target.value);
              e.target.selectedIndex = 0;
            }
          }}
        >
          <option value="">
            {slugs.length >= MAX_COMPARE
              ? `Limit reached (${MAX_COMPARE} max), remove one first`
              : 'Pick a kite to add...'}
          </option>
          {Object.entries(availableByBrand).map(([brand, list]) => (
            <optgroup key={brand} label={brand}>
              {list.map((k) => (
                <option key={k.slug} value={k.slug}>
                  {k.model} {k.year}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
    </Card>
  );

  const PopularMatchups = (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        Popular head-to-head comparisons ({KITE_MATCHUPS.length})
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {KITE_MATCHUPS.map((m) => {
          const ka = bySlug.get(m.kiteA);
          const kb = bySlug.get(m.kiteB);
          if (!ka || !kb) return null;
          return (
            <Link key={m.slug} href={`/compare/${m.slug}`} className="block">
              <Card className="h-full p-4 transition-all hover:border-accent hover:shadow-sm">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                  {m.category}
                </p>
                <p className="mt-1 text-xs font-bold text-foreground">
                  {ka.brand} {ka.model} vs {kb.brand} {kb.model}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-muted">{m.angle}</p>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );

  if (slugs.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-foreground">Compare kites</h1>
        {Header}
        <Card className="p-8 text-center">
          <p className="mb-3 text-sm text-muted">Pick up to 3 kites above or start with a popular matchup below.</p>
          <Link href="/kites" className="text-sm font-semibold text-accent hover:underline">
            Browse all kites →
          </Link>
        </Card>
        {PopularMatchups}
      </div>
    );
  }

  if (kitesInCompare.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <h1 className="mb-5 text-3xl font-extrabold tracking-tight text-foreground">Compare kites</h1>
        {Header}
        <Card className="p-8 text-center">
          <p className="mb-2 text-sm text-muted">
            Could not find: <span className="font-mono">{missing.join(', ')}</span>
          </p>
          <Link href="/kites" className="text-sm font-semibold text-accent hover:underline">
            Browse all kites →
          </Link>
        </Card>
        {PopularMatchups}
      </div>
    );
  }

  const specRows: Array<{ label: string; get: (k: Kite) => string }> = [
    { label: 'Canopy Shape', get: (k) => k.canopy_shape.toUpperCase() },
    { label: 'Aspect Ratio', get: (k) => k.aspect_ratio.replace('-', ' ') },
    { label: 'Struts', get: (k) => (k.strut_count === 0 ? 'Strutless' : String(k.strut_count)) },
    { label: 'Bar System', get: (k) => (k.bar_type === 'high-y' ? 'High-Y' : k.bar_type === 'low-v' ? 'Low-V' : 'Both') },
    { label: 'Bar Pressure', get: (k) => k.bar_pressure },
    { label: 'Flying Style', get: (k) => k.flying_style.replace(/-/g, ' ') },
    { label: 'Turning Speed', get: (k) => k.turning_speed },
    { label: 'Low-End Power', get: (k) => `${k.low_end_power}/10` },
    { label: 'Depower Range', get: (k) => `${k.depower_range}/10` },
    { label: 'Relaunch', get: (k) => k.relaunch },
    { label: 'Wind Range', get: (k) => `${k.wind_range_low}–${k.wind_range_high} kt` },
    { label: 'Sizes', get: (k) => `${k.sizes.join(', ')}m` },
    { label: 'Freeride', get: (k) => `${k.discipline_scores.freeride}/100` },
    { label: 'Big Air', get: (k) => `${k.discipline_scores.big_air}/100` },
    { label: 'Wave', get: (k) => `${k.discipline_scores.wave}/100` },
    { label: 'Foil', get: (k) => `${k.discipline_scores.foil}/100` },
    { label: 'Freestyle', get: (k) => `${k.discipline_scores.freestyle}/100` },
    { label: 'Construction', get: (k) => (k.aluula ? 'Aluula' : k.brainchild ? 'Brainchild' : 'Dacron') },
    { label: 'Retail Price', get: (k) => `$${k.price_new.toLocaleString()}` },
    { label: 'Review Score', get: (k) => (k.structured_review ? `${k.structured_review.rating.toFixed(1)}/5` : '-') },
  ];

  const rows = specRows.map((row) => {
    const values = orderedKites.map(({ kite }) => row.get(kite));
    const highlight = new Set(values).size > 1;
    return { label: row.label, values, highlight };
  });

  const visibleRows = showOnlyDifferences ? rows.filter((r) => r.highlight) : rows;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Compare kites</h1>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted">
          <input
            type="checkbox"
            checked={showOnlyDifferences}
            onChange={(e) => setShowOnlyDifferences(e.target.checked)}
            className="h-4 w-4 rounded accent-accent"
          />
          Differences only
        </label>
      </div>

      {Header}

      {missing.length > 0 && (
        <Alert status="warning" className="mb-4 rounded-2xl">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>
              Could not find: <span className="font-mono">{missing.join(', ')}</span>
            </Alert.Description>
          </Alert.Content>
        </Alert>
      )}

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[520px] border-collapse">
          <thead>
            <tr className="border-b border-border bg-surface-secondary">
              <th className="w-36 p-3.5 text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                Spec
              </th>
              {orderedKites.map(({ kite, score }) => (
                <th key={kite.id} className="border-l border-border p-3.5 text-center align-top">
                  <div className="flex flex-col items-center gap-1.5">
                    <Link href={`/kite/${kite.slug}`} className="hover:text-accent">
                      <p className="text-sm font-bold text-foreground">{kite.model}</p>
                      <p className="font-mono text-[11px] font-normal text-muted">
                        {kite.brand} {kite.year}
                      </p>
                    </Link>
                    <Chip size="sm" variant="soft" color="accent" className="rounded-full font-mono text-[11px] font-bold">
                      {displayFitScore(score)}% fit
                    </Chip>
                    <button
                      type="button"
                      onClick={() => removeKite(kite.slug)}
                      className="font-mono text-[10px] uppercase tracking-wider text-muted hover:text-sand"
                    >
                      Remove
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {visibleRows.map((row) => (
              <tr key={row.label} className={row.highlight ? 'bg-surface-secondary/50' : ''}>
                <td className="p-3.5 font-mono text-[11px] font-semibold text-muted">{row.label}</td>
                {row.values.map((val, i) => (
                  <td
                    key={i}
                    className={`border-l border-border/60 p-3.5 text-center font-mono text-xs capitalize tabular-nums ${
                      row.highlight ? 'font-semibold text-foreground' : 'text-muted'
                    }`}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {orderedKites.length >= 2 && (
        <div className="mt-4 flex justify-end">
          <Link
            href={`/quiver?k=${orderedKites
              .map(({ kite }, idx) => `${kite.slug}:${idx === 0 ? 12 : idx === 1 ? 9 : 7}`)
              .join(',')}`}
            className="button button--sm button--secondary rounded-full px-4 font-semibold"
          >
            Test these kites in Quiver Builder →
          </Link>
        </div>
      )}

      {PopularMatchups}
    </div>
  );
}
