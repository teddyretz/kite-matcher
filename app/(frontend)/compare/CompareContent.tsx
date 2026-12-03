'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics/react';
import { Button, Card, Chip, Input, Label, Slider, Surface } from '@heroui/react';
import type { DisciplineKey, Kite, SkillLevel } from '@/lib/types';
import { displayFitScore, scoreKite } from '@/lib/matcher';
import { KITE_MATCHUPS } from '@/lib/matchups';
import { primaryDisciplineForKite } from '@/lib/seo';
import { getKiteScorecard, SCORECARD_CATEGORIES } from '@/lib/scorecard';
import { filtersToRiderProfile, useFilters } from '@/lib/useFilters';
import { useUrlSearchParams } from '@/lib/useUrlParams';
import type { KiteCardUsedDealSummary } from '@/components/KiteCard';

const MAX_COMPARE = 3;
const DEFAULT_PAIR = ['duotone-evo-sls-2026', 'north-orbit-2026'] as const;

const DISCIPLINES: Array<{ value: DisciplineKey; label: string }> = [
  { value: 'freeride', label: 'Freeride' },
  { value: 'big_air', label: 'Big Air' },
  { value: 'wave', label: 'Wave' },
  { value: 'foil', label: 'Foil' },
  { value: 'freestyle', label: 'Freestyle' },
];

const DISCIPLINE_LABEL: Record<DisciplineKey, string> = {
  freeride: 'Freeride',
  big_air: 'Big Air',
  wave: 'Wave',
  foil: 'Foil',
  freestyle: 'Freestyle',
};

const LEVELS: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];

export default function CompareContent({
  allKites,
  usedDealSummaries = {},
}: {
  allKites: Kite[];
  usedDealSummaries?: Record<string, KiteCardUsedDealSummary>;
}) {
  const { searchParams, setSearchParams } = useUrlSearchParams();
  const { filters, setFilters } = useFilters();
  const [showOnlyDifferences, setShowOnlyDifferences] = useState(false);
  const [sameDisciplineOnly, setSameDisciplineOnly] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cleared, setCleared] = useState(false);
  const [copied, setCopied] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const bySlug = useMemo(() => new Map(allKites.map((k) => [k.slug, k])), [allKites]);

  const defaultSlugs = useMemo(() => {
    const pair = DEFAULT_PAIR.filter((s) => bySlug.has(s));
    if (pair.length >= 2) return pair;
    return allKites.slice(0, 2).map((k) => k.slug);
  }, [bySlug, allKites]);

  const rawKitesParam = searchParams.get('kites');
  const slugs = useMemo(() => {
    if (rawKitesParam !== null) {
      return rawKitesParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    return cleared ? [] : defaultSlugs;
  }, [rawKitesParam, cleared, defaultSlugs]);

  const isDefaultPreview = rawKitesParam === null && !cleared && slugs.length > 0;

  const kitesInCompare = useMemo(
    () => slugs.map((s) => bySlug.get(s)).filter((k): k is Kite => Boolean(k)),
    [slugs, bySlug],
  );
  const missing = slugs.filter((s) => !bySlug.has(s));
  const anchorDiscipline = kitesInCompare[0] ? primaryDisciplineForKite(kitesInCompare[0]) : null;

  const profile = useMemo(() => filtersToRiderProfile(filters), [filters]);

  const orderedKites = useMemo(() => {
    return kitesInCompare
      .map((kite) => ({ kite, score: scoreKite(kite, profile) }))
      .sort((a, b) => b.score - a.score);
  }, [kitesInCompare, profile]);

  const updateKites = useCallback(
    (newSlugs: string[], source: 'dropdown' | 'preset' = 'dropdown') => {
      setCleared(newSlugs.length === 0);
      setSearchParams((params) => {
        if (newSlugs.length > 0) params.set('kites', newSlugs.join(','));
        else params.delete('kites');
      });
      track('compare_updated', {
        kite_slugs: newSlugs.join(','),
        count: newSlugs.length,
        source,
      });
    },
    [setSearchParams],
  );

  const addKite = (slug: string) => {
    if (!slug || slugs.includes(slug) || slugs.length >= MAX_COMPARE) return;
    track('kite_added_to_compare', { slug, source: 'compare_page' });
    updateKites([...slugs, slug], 'dropdown');
    setPickerQuery('');
    setPickerOpen(false);
  };

  const removeKite = (slug: string) => {
    updateKites(
      slugs.filter((s) => s !== slug),
      'dropdown',
    );
  };

  const clearAll = () => {
    updateKites([], 'dropdown');
  };

  const copyCompareLink = async () => {
    try {
      const url = new URL(window.location.href);
      if (slugs.length > 0 && !url.searchParams.get('kites')) {
        url.searchParams.set('kites', slugs.join(','));
      }
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  };

  const available = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return allKites
      .filter((k) => {
        if (slugs.includes(k.slug)) return false;
        if (sameDisciplineOnly && anchorDiscipline && primaryDisciplineForKite(k) !== anchorDiscipline) {
          return false;
        }
        if (q) {
          const disc = DISCIPLINE_LABEL[primaryDisciplineForKite(k)];
          const hay = `${k.brand} ${k.model} ${k.year} ${disc}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`));
  }, [allKites, slugs, sameDisciplineOnly, anchorDiscipline, pickerQuery]);

  const availableByBrand = useMemo(() => {
    const groups: Record<string, Kite[]> = {};
    for (const k of available) (groups[k.brand] ??= []).push(k);
    return groups;
  }, [available]);

  const Header = (
    <Card className="mb-6 space-y-4 p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            Score for discipline
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DISCIPLINES.map((d) => (
              <Button
                key={d.value}
                size="sm"
                variant={filters.discipline === d.value ? 'primary' : 'tertiary'}
                aria-pressed={filters.discipline === d.value}
                onPress={() => setFilters({ discipline: d.value })}
                className="rounded-xl text-xs font-semibold"
              >
                {d.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
            Skill level
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {LEVELS.map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={filters.level === lvl ? 'primary' : 'tertiary'}
                aria-pressed={filters.level === lvl}
                onPress={() => setFilters({ level: lvl })}
                className="rounded-xl text-xs font-semibold capitalize"
              >
                {lvl}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <Slider
            minValue={10}
            maxValue={35}
            step={1}
            value={filters.windKnots}
            onChange={(val) => setFilters({ windKnots: Array.isArray(val) ? val[0] : val })}
            className="w-full"
          >
            <Label className="text-xs font-medium text-muted">Typical wind</Label>
            <Slider.Output className="font-mono text-xs font-bold tabular-nums text-accent">
              {() => `${filters.windKnots} kt`}
            </Slider.Output>
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
          </Slider>
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
            <span>10 kt</span>
            <span>35 kt</span>
          </div>
        </div>
      </div>

      {/* Brand-grouped searchable combobox */}
      <div
        ref={pickerRef}
        className="border-t border-border pt-4"
        onBlur={(e) => {
          if (!pickerRef.current?.contains(e.relatedTarget as Node | null)) {
            setPickerOpen(false);
          }
        }}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="compare-kite-picker"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-muted"
          >
            Add kite ({slugs.length}/{MAX_COMPARE})
          </label>
          {anchorDiscipline && (
            <button
              type="button"
              role="switch"
              aria-checked={sameDisciplineOnly}
              onClick={() => setSameDisciplineOnly((v) => !v)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                sameDisciplineOnly
                  ? 'border-accent bg-accent-soft text-accent-soft-foreground'
                  : 'border-border bg-surface-secondary text-muted hover:text-foreground'
              }`}
            >
              Same discipline only ({DISCIPLINE_LABEL[anchorDiscipline]})
            </button>
          )}
        </div>

        <div className="relative">
          <Input
            id="compare-kite-picker"
            type="search"
            variant="secondary"
            fullWidth
            disabled={slugs.length >= MAX_COMPARE}
            value={pickerQuery}
            onFocus={() => setPickerOpen(true)}
            onChange={(e) => {
              setPickerQuery(e.target.value);
              setPickerOpen(true);
            }}
            placeholder={
              slugs.length >= MAX_COMPARE
                ? `Limit reached (${MAX_COMPARE} max) - remove a kite to add another`
                : 'Search by brand, model, or discipline (e.g. Duotone, Rebel, Big Air)...'
            }
            className="min-h-10 border border-border"
          />

          {pickerOpen && slugs.length < MAX_COMPARE && (
            <Surface className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-border bg-overlay p-2 shadow-xl">
              {Object.keys(availableByBrand).length > 0 ? (
                <div className="space-y-2">
                  {Object.entries(availableByBrand).map(([brand, list]) => (
                    <div key={brand}>
                      <p className="px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
                        {brand}
                      </p>
                      <div className="space-y-0.5">
                        {list.map((k) => {
                          const disc = DISCIPLINE_LABEL[primaryDisciplineForKite(k)];
                          return (
                            <button
                              key={k.slug}
                              type="button"
                              onClick={() => addKite(k.slug)}
                              className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent-soft"
                            >
                              <span className="font-semibold text-foreground">
                                {k.model} <span className="font-mono text-muted">({k.year})</span>
                              </span>
                              <span className="shrink-0 font-mono text-[11px] text-muted">
                                {disc} · ${k.price_new.toLocaleString()}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="p-3 text-center text-xs text-muted">
                  No matching kites available.
                </p>
              )}
            </Surface>
          )}
        </div>
      </div>
    </Card>
  );

  const PopularMatchups = (
    <section className="mt-10 border-t border-border pt-6">
      <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        Popular comparisons ({KITE_MATCHUPS.length})
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {KITE_MATCHUPS.map((m) => {
          const ka = bySlug.get(m.kiteA);
          const kb = bySlug.get(m.kiteB);
          if (!ka || !kb) return null;
          return (
            <Link key={m.slug} href={`/compare/${m.slug}`} className="group block">
              <Card className="h-full p-4 transition-shadow group-hover:shadow-md">
                <Chip size="sm" variant="soft" color="accent" className="mb-1.5 self-start rounded-full text-[10px] font-semibold">
                  {m.category}
                </Chip>
                <p className="text-xs font-bold text-foreground group-hover:text-accent">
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

  const specRows: Array<{ label: string; get: (k: Kite) => string }> = [
    { label: 'Canopy Shape', get: (k) => k.canopy_shape.toUpperCase() },
    { label: 'Aspect Ratio', get: (k) => k.aspect_ratio.replace('-', ' ') },
    { label: 'Struts', get: (k) => (k.strut_count === 0 ? 'Strutless' : `${k.strut_count}-Strut`) },
    { label: 'Construction', get: (k) => (k.aluula ? 'Aluula' : k.brainchild ? 'Brainchild' : 'Dacron') },
    { label: 'Bar System', get: (k) => (k.bar_type === 'high-y' ? 'High-Y' : k.bar_type === 'low-v' ? 'Low-V' : 'High-Y / Low-V') },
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
    { label: 'Retail Price', get: (k) => `$${k.price_new.toLocaleString()}` },
    { label: 'Review Score', get: (k) => (k.structured_review ? `${k.structured_review.rating.toFixed(1)}/5` : '-') },
    { label: 'Scorecard Source', get: (k) => getKiteScorecard(k).sourceLabel },
    ...SCORECARD_CATEGORIES.map((cat) => ({
      label: `${cat.label} (/10)`,
      get: (k: Kite) => `${getKiteScorecard(k).scores[cat.key].toFixed(1)}/10`,
    })),
  ];

  const rows = specRows.map((row) => {
    const values = orderedKites.map(({ kite }) => row.get(kite));
    const highlight = new Set(values).size > 1;
    return { label: row.label, values, highlight };
  });

  const visibleRows = showOnlyDifferences ? rows.filter((r) => r.highlight) : rows;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Compare kites
          </h1>
          {isDefaultPreview && (
            <p className="mt-1 text-xs text-muted">
              Showing flagship matchup. Swap kites above or click Clear all to start fresh.
            </p>
          )}
        </div>
        {orderedKites.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={showOnlyDifferences ? 'primary' : 'tertiary'}
              aria-pressed={showOnlyDifferences}
              onPress={() => setShowOnlyDifferences((v) => !v)}
              className="rounded-full text-xs font-semibold"
            >
              {showOnlyDifferences ? 'Differences only ✓' : 'Differences only'}
            </Button>
            <Button
              size="sm"
              variant="tertiary"
              onPress={copyCompareLink}
              className="rounded-full text-xs font-semibold"
            >
              {copied ? 'Link copied ✓' : 'Copy link'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onPress={clearAll}
              className="rounded-full text-xs font-semibold text-muted hover:text-sand"
            >
              Clear all
            </Button>
          </div>
        )}
      </div>

      {Header}

      {missing.length > 0 && (
        <div className="mb-4 rounded-xl border-l-4 border-sand bg-sand-light px-4 py-2.5 text-xs text-foreground">
          Could not find: <span className="font-mono">{missing.join(', ')}</span>
        </div>
      )}

      {orderedKites.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="mb-3 text-sm text-muted">
            Pick up to 3 kites using the searchable picker above or load a popular matchup below.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              size="sm"
              variant="primary"
              onPress={() => updateKites([...defaultSlugs], 'preset')}
              className="rounded-full text-xs font-semibold"
            >
              Load flagship matchup
            </Button>
            <Link href="/kites" className="button button--sm button--tertiary rounded-full text-xs font-semibold">
              Browse all kites →
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <Card className="overflow-x-auto p-0 md:overflow-clip">
            <table className="w-full min-w-[540px] border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="sticky left-0 z-30 w-36 border-b border-border bg-surface-secondary p-3.5 text-left font-mono text-[10px] font-semibold uppercase tracking-wider text-muted md:top-16">
                    Spec
                  </th>
                  {orderedKites.map(({ kite, score }) => {
                    const dealSummary = usedDealSummaries[kite.slug];
                    return (
                      <th
                        key={kite.id}
                        className="z-20 border-b border-l border-border bg-surface-secondary p-3.5 text-center align-top md:sticky md:top-16"
                      >
                        <div className="flex flex-col items-center gap-1.5">
                          <Link href={`/kite/${kite.slug}`} className="hover:text-accent">
                            <p className="text-sm font-bold text-foreground">{kite.model}</p>
                            <p className="font-mono text-[11px] font-normal text-muted">
                              {kite.brand} {kite.year} · ${kite.price_new.toLocaleString()}
                            </p>
                          </Link>
                          <div className="flex flex-wrap items-center justify-center gap-1">
                            <Chip
                              size="sm"
                              variant="soft"
                              color="accent"
                              className="rounded-full font-mono text-[11px] font-bold tabular-nums"
                            >
                              {displayFitScore(score)}% fit
                            </Chip>
                            {dealSummary && dealSummary.count > 0 && (
                              <Link
                                href={`/deals?kite=${kite.slug}`}
                                onClick={() =>
                                  track('retailer_outbound_click', {
                                    kite_slug: kite.slug,
                                    brand: kite.brand,
                                    source_page: 'compare',
                                    match_score: displayFitScore(score),
                                  })
                                }
                              >
                                <Chip
                                  size="sm"
                                  variant="soft"
                                  color="success"
                                  className="cursor-pointer rounded-full text-[10px] font-semibold"
                                >
                                  View deals ({dealSummary.count})
                                </Chip>
                              </Link>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeKite(kite.slug)}
                            className="font-mono text-[10px] uppercase tracking-wider text-muted hover:text-sand"
                          >
                            Remove
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, rowIdx) => {
                  const rowBorder = rowIdx < visibleRows.length - 1 ? 'border-b border-border' : '';
                  return (
                    <tr key={row.label} className={row.highlight ? 'bg-accent/5' : ''}>
                      <td
                        className={`sticky left-0 z-10 bg-surface p-3 font-mono text-[11px] font-semibold text-muted ${rowBorder}`}
                      >
                        {row.label}
                      </td>
                      {row.values.map((val, i) => (
                        <td
                          key={i}
                          className={`border-l border-border p-3 text-center font-mono text-xs tabular-nums capitalize ${rowBorder} ${
                            row.highlight ? 'font-semibold text-foreground' : 'text-muted'
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })}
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
        </>
      )}

      {PopularMatchups}
    </div>
  );
}
