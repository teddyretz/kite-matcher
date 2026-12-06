'use client';

import { useState } from 'react';
import { Button, Chip, Label, Separator, Slider } from '@heroui/react';
import type { DisciplineKey, SkillLevel } from '@/lib/types';
import type {
  BarPreference,
  BarPressurePreference,
  BoardType,
  DisciplineSubFocus,
  FlyingStylePreference,
  KiteConstruction,
} from '@/lib/matcher';

export interface AdvisorControlValues {
  discipline: DisciplineKey;
  subFocus: DisciplineSubFocus;
  boardType: BoardType;
  level: SkillLevel;
  barType: BarPreference;
  construction: KiteConstruction;
  barPressure: BarPressurePreference;
  flyingStyle: FlyingStylePreference;
  windKnots: number;
  budget: number;
  riderWeightKg: number | null;
}

interface AdvisorControlsProps extends AdvisorControlValues {
  onChange: (updates: Partial<AdvisorControlValues>) => void;
  compact?: boolean;
  progressiveDisclosure?: boolean;
}

const DISCIPLINES: Array<{ value: DisciplineKey; label: string }> = [
  { value: 'freeride', label: 'Freeride' },
  { value: 'big_air', label: 'Big Air' },
  { value: 'wave', label: 'Wave' },
  { value: 'foil', label: 'Foil' },
  { value: 'freestyle', label: 'Freestyle' },
];

const BIG_AIR_FOCUS: Array<{ value: DisciplineSubFocus; label: string }> = [
  { value: 'all', label: 'All-Around' },
  { value: 'boosting', label: 'Pure Boosting' },
  { value: 'looping', label: 'Looping' },
];

const FOIL_FOCUS: Array<{ value: DisciplineSubFocus; label: string }> = [
  { value: 'all', label: 'Freeride / Lightwind' },
  { value: 'wave_foil', label: 'Wave / Drift' },
  { value: 'foil_boosting', label: 'Foil Boosting' },
];

const BOARDS: Array<{ value: BoardType; label: string }> = [
  { value: 'twin-tip', label: 'Twin-tip' },
  { value: 'surfboard', label: 'Surfboard' },
  { value: 'hydrofoil', label: 'Hydrofoil' },
];

const LEVELS: Array<{ value: SkillLevel; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const BAR_SYSTEMS: Array<{ value: BarPreference; label: string }> = [
  { value: 'any', label: 'Any bar' },
  { value: 'low-v', label: 'Low-V' },
  { value: 'high-y', label: 'High-Y' },
];

const CONSTRUCTIONS: Array<{ value: KiteConstruction; label: string }> = [
  { value: 'all', label: 'Any' },
  { value: 'dacron', label: 'Dacron' },
  { value: 'aluula', label: 'Aluula' },
  { value: 'brainchild', label: 'Brainchild' },
];

const BAR_PRESSURES: Array<{ value: BarPressurePreference; label: string }> = [
  { value: 'any', label: 'Any' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
];

const FLYING_STYLES: Array<{ value: FlyingStylePreference; label: string }> = [
  { value: 'any', label: 'Any' },
  { value: 'sheet-and-go', label: 'Sheet & go' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'active', label: 'Active' },
];

const KT_TO_MPH = 1.15078;
const KG_TO_LBS = 2.20462;

function SegmentedGroup<T extends string>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onSelect: (next: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-medium text-muted">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <Button
              key={option.value}
              size="sm"
              variant={active ? 'primary' : 'tertiary'}
              aria-pressed={active}
              onPress={() => onSelect(option.value)}
              className="flex-1 min-w-fit whitespace-nowrap rounded-xl px-3 text-xs font-semibold"
            >
              {option.label}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}

function UnitPill<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: readonly T[];
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <span
      role="group"
      aria-label={ariaLabel}
      className="inline-flex rounded-lg border border-border bg-surface-secondary p-0.5 text-[10px] font-semibold"
    >
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
          className={`rounded-md px-1.5 py-0.5 transition-colors ${
            value === opt
              ? 'bg-accent text-accent-foreground'
              : 'text-muted hover:text-foreground'
          }`}
        >
          {opt}
        </button>
      ))}
    </span>
  );
}

export default function AdvisorControls({
  discipline,
  subFocus,
  boardType,
  level,
  barType,
  construction,
  barPressure,
  flyingStyle,
  windKnots,
  budget,
  riderWeightKg,
  onChange,
  compact = false,
  progressiveDisclosure = false,
}: AdvisorControlsProps) {
  const [windUnit, setWindUnit] = useState<'kt' | 'mph'>('kt');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [advancedOpen, setAdvancedOpen] = useState(!progressiveDisclosure);

  const activeAdvancedCount = [
    boardType !== 'twin-tip',
    barType !== 'any',
    construction !== 'all',
    barPressure !== 'any',
    flyingStyle !== 'any',
    budget < 5000,
  ].filter(Boolean).length;

  const formatWind = (kt: number) =>
    windUnit === 'kt' ? `${kt} kt` : `${Math.round(kt * KT_TO_MPH)} mph`;

  const formatWeight = (kg: number | null) => {
    if (kg === null) return 'Not set';
    return weightUnit === 'kg'
      ? `${kg} kg`
      : `${Math.round(kg * KG_TO_LBS)} lbs`;
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Primary Controls (Always Visible): Discipline, Optional Focus, Skill Level, Typical Wind, Rider Weight */}
      <SegmentedGroup
        label="Discipline"
        value={discipline}
        options={DISCIPLINES}
        onSelect={(next) => {
          const nextBoard: BoardType =
            next === 'foil'
              ? 'hydrofoil'
              : next === 'wave'
                ? 'surfboard'
                : next === 'big_air' || next === 'freestyle'
                  ? 'twin-tip'
                  : boardType;
          onChange({ discipline: next, subFocus: 'all', boardType: nextBoard });
        }}
      />

      {discipline === 'big_air' && (
        <SegmentedGroup
          label="Big Air focus"
          value={subFocus === 'boosting' || subFocus === 'looping' ? subFocus : 'all'}
          options={BIG_AIR_FOCUS}
          onSelect={(next) => onChange({ subFocus: next })}
        />
      )}

      {discipline === 'foil' && (
        <SegmentedGroup
          label="Foil focus"
          value={subFocus === 'wave_foil' || subFocus === 'foil_boosting' ? subFocus : 'all'}
          options={FOIL_FOCUS}
          onSelect={(next) => onChange({ subFocus: next, boardType: 'hydrofoil' })}
        />
      )}

      <SegmentedGroup
        label="Skill level"
        value={level}
        options={LEVELS}
        onSelect={(next) => onChange({ level: next })}
      />

      <div className={`grid sm:grid-cols-2 ${compact ? 'gap-3' : 'gap-4'}`}>
        <div>
          <Slider
            minValue={10}
            maxValue={35}
            step={1}
            value={windKnots}
            onChange={(val) => onChange({ windKnots: Array.isArray(val) ? val[0] : val })}
            className="w-full"
          >
            <div className="col-span-full mb-1 flex items-center justify-between gap-2">
              <Label className="text-xs font-medium text-muted">Typical wind</Label>
              <div className="flex items-center gap-2">
                <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
                  {() => formatWind(windKnots)}
                </Slider.Output>
                <UnitPill
                  value={windUnit}
                  options={['kt', 'mph'] as const}
                  onChange={setWindUnit}
                  ariaLabel="Wind speed unit"
                />
              </div>
            </div>
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
          </Slider>
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
            <span>{formatWind(10)}</span>
            <span>{formatWind(35)}</span>
          </div>
        </div>

        <div>
          <Slider
            minValue={50}
            maxValue={120}
            step={1}
            value={riderWeightKg ?? 80}
            onChange={(val) => onChange({ riderWeightKg: Array.isArray(val) ? val[0] : val })}
            className="w-full"
          >
            <div className="col-span-full mb-1 flex items-center justify-between gap-2">
              <Label className="text-xs font-medium text-muted">Rider weight</Label>
              <div className="flex items-center gap-1.5">
                <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
                  {() => formatWeight(riderWeightKg)}
                </Slider.Output>
                {riderWeightKg !== null && (
                  <button
                    type="button"
                    onClick={() => onChange({ riderWeightKg: null })}
                    className="text-[11px] font-medium text-muted hover:text-sand"
                  >
                    Clear
                  </button>
                )}
                <UnitPill
                  value={weightUnit}
                  options={['kg', 'lbs'] as const}
                  onChange={setWeightUnit}
                  ariaLabel="Rider weight unit"
                />
              </div>
            </div>
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
          </Slider>
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
            <span>{weightUnit === 'kg' ? '50 kg' : `${Math.round(50 * KG_TO_LBS)} lbs`}</span>
            <span>{weightUnit === 'kg' ? '120 kg' : `${Math.round(120 * KG_TO_LBS)} lbs`}</span>
          </div>
        </div>
      </div>

      {/* Advanced Tuning (Progressive Disclosure) */}
      <Separator />

      {progressiveDisclosure && (
        <button
          type="button"
          onClick={() => setAdvancedOpen((prev) => !prev)}
          aria-expanded={advancedOpen}
          className="flex min-h-10 w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary px-3.5 py-2 text-left transition-colors hover:border-accent"
        >
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-foreground">
              Advanced tuning
            </span>
            <span className="hidden text-[11px] text-muted sm:inline">
              Board, bar system, construction, feel &amp; max price
            </span>
            {activeAdvancedCount > 0 && (
              <Chip size="sm" variant="soft" color="accent" className="rounded-full text-[10px]">
                {activeAdvancedCount} active
              </Chip>
            )}
          </div>
          <span className="font-mono text-xs text-muted">
            {advancedOpen ? 'Hide ↑' : 'Expand ↓'}
          </span>
        </button>
      )}

      {advancedOpen && (
        <div className="space-y-4 pt-1">
          <div className={`grid gap-4 ${compact ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
            <SegmentedGroup
              label="Board"
              value={boardType}
              options={BOARDS}
              onSelect={(next) => onChange({ boardType: next })}
            />
            <SegmentedGroup
              label="Bar system"
              value={barType}
              options={BAR_SYSTEMS}
              onSelect={(next) => onChange({ barType: next })}
            />
            <SegmentedGroup
              label="Construction"
              value={construction}
              options={CONSTRUCTIONS}
              onSelect={(next) => onChange({ construction: next })}
            />
            <SegmentedGroup
              label="Bar pressure"
              value={barPressure}
              options={BAR_PRESSURES}
              onSelect={(next) => onChange({ barPressure: next })}
            />
            <SegmentedGroup
              label="Flying style"
              value={flyingStyle}
              options={FLYING_STYLES}
              onSelect={(next) => onChange({ flyingStyle: next })}
            />
            <div className="self-end">
              <Slider
                minValue={800}
                maxValue={5000}
                step={100}
                value={budget}
                onChange={(val) => onChange({ budget: Array.isArray(val) ? val[0] : val })}
                className="w-full"
              >
                <Label className="text-xs font-medium text-muted">Max price</Label>
                <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
                  {() => (budget >= 5000 ? 'No limit' : `$${budget.toLocaleString()}`)}
                </Slider.Output>
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>
              <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
                <span>$800</span>
                <span>$5,000+</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
