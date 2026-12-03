'use client';

import { useState } from 'react';
import { Button, Card, Label, Separator, Slider } from '@heroui/react';
import type { Kite } from '@/lib/types';
import { useFilters, type CanopyFilter, type SkillLevel } from '@/lib/useFilters';

interface KiteFiltersProps {
  kites: Kite[];
}

const SKILL_LEVELS: SkillLevel[] = ['beginner', 'intermediate', 'advanced'];
const CANOPY_OPTIONS: Array<{ value: CanopyFilter; label: string }> = [
  { value: '', label: 'All shapes' },
  { value: 'delta', label: 'Delta' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'bow', label: 'Bow' },
  { value: 'open-c', label: 'Open-C' },
  { value: 'c', label: 'C-Kite' },
  { value: 'foil', label: 'Foil' },
];

export default function KiteFilters({ kites }: KiteFiltersProps) {
  const { filters, setFilters, reset } = useFilters();
  const [mobileOpen, setMobileOpen] = useState(false);

  const brands = [...new Set(kites.map((k) => k.brand))].sort();
  const years = [...new Set(kites.map((k) => k.year))].sort((a, b) => b - a);

  const toggleBrand = (brand: string) => {
    const next = filters.brands.includes(brand)
      ? filters.brands.filter((b) => b !== brand)
      : [...filters.brands, brand];
    setFilters({ brands: next });
  };

  const toggleSkill = (skill: SkillLevel) => {
    const next = filters.skill.includes(skill)
      ? filters.skill.filter((s) => s !== skill)
      : [...filters.skill, skill];
    setFilters({ skill: next });
  };

  const filterContent = (
    <div className="space-y-5">
      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Year</h4>
        <select
          aria-label="Filter by year"
          value={filters.year}
          onChange={(e) => setFilters({ year: e.target.value })}
          className="min-h-9 w-full rounded-xl border border-border bg-surface-secondary px-3 py-1.5 font-mono text-xs text-foreground"
        >
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Canopy shape</h4>
        <select
          aria-label="Filter by canopy shape"
          value={filters.canopy}
          onChange={(e) => setFilters({ canopy: e.target.value as CanopyFilter })}
          className="min-h-9 w-full rounded-xl border border-border bg-surface-secondary px-3 py-1.5 text-xs text-foreground"
        >
          {CANOPY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Bar system</h4>
        <div className="grid grid-cols-3 gap-1.5">
          {([
            ['', 'Any'],
            ['low-v', 'Low-V'],
            ['high-y', 'High-Y'],
          ] as const).map(([val, label]) => (
            <Button
              key={label}
              size="sm"
              variant={filters.barType === val ? 'primary' : 'tertiary'}
              onPress={() => setFilters({ barType: val })}
              aria-pressed={filters.barType === val}
              className="rounded-xl px-2 text-xs font-semibold"
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Construction</h4>
        <div className="grid grid-cols-2 gap-1.5">
          {(['all', 'dacron', 'aluula', 'brainchild'] as const).map((val) => (
            <Button
              key={val}
              size="sm"
              variant={filters.construction === val ? 'primary' : 'tertiary'}
              onPress={() => setFilters({ construction: val })}
              aria-pressed={filters.construction === val}
              className="rounded-xl px-2 text-xs font-semibold capitalize"
            >
              {val === 'all' ? 'Any' : val}
            </Button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Skill level</h4>
        <div className="space-y-1.5">
          {SKILL_LEVELS.map((skill) => (
            <label
              key={skill}
              className="flex cursor-pointer items-center gap-2 text-xs capitalize text-muted hover:text-foreground"
            >
              <input
                type="checkbox"
                checked={filters.skill.includes(skill)}
                onChange={() => toggleSkill(skill)}
                className="h-4 w-4 rounded accent-accent"
              />
              {skill}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Aspect ratio</h4>
        <select
          aria-label="Filter by aspect ratio"
          value={filters.aspect}
          onChange={(e) => setFilters({ aspect: e.target.value as typeof filters.aspect })}
          className="min-h-9 w-full rounded-xl border border-border bg-surface-secondary px-3 py-1.5 text-xs text-foreground"
        >
          <option value="">All</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="medium-high">Medium-High</option>
          <option value="high">High</option>
          <option value="very-high">Very High</option>
        </select>
      </div>

      <div>
        <h4 className="mb-1.5 text-xs font-semibold text-muted">Brand</h4>
        <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
          {brands.map((brand) => (
            <label
              key={brand}
              className="flex cursor-pointer items-center gap-2 text-xs text-muted hover:text-foreground"
            >
              <input
                type="checkbox"
                checked={filters.brands.includes(brand)}
                onChange={() => toggleBrand(brand)}
                className="h-4 w-4 rounded accent-accent"
              />
              {brand}
            </label>
          ))}
        </div>
      </div>

      <Slider
        minValue={500}
        maxValue={5000}
        step={100}
        value={filters.budget}
        onChange={(v) => setFilters({ budget: Array.isArray(v) ? v[0] : v })}
        className="w-full"
      >
        <div className="mb-1 flex items-baseline justify-between">
          <Label className="text-xs font-semibold text-muted">Max price</Label>
          <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
            {() => (filters.budget >= 5000 ? 'No limit' : `$${filters.budget.toLocaleString()}`)}
          </Slider.Output>
        </div>
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>

      <Separator />

      <Button
        variant="tertiary"
        size="sm"
        fullWidth
        onPress={reset}
        className="rounded-xl font-semibold"
      >
        Reset filters
      </Button>
    </div>
  );

  return (
    <>
      <Button
        variant="tertiary"
        fullWidth
        className="mb-4 rounded-2xl lg:hidden"
        onPress={() => setMobileOpen((prev) => !prev)}
      >
        {mobileOpen ? 'Hide filters' : 'Show filters'}
      </Button>

      <div className="hidden w-64 shrink-0 lg:block">
        <Card className="sticky top-20 p-5">
          <h3 className="mb-4 text-sm font-bold text-foreground">Filters</h3>
          {filterContent}
        </Card>
      </div>

      {mobileOpen && (
        <Card className="mb-4 p-5 lg:hidden">{filterContent}</Card>
      )}
    </>
  );
}
