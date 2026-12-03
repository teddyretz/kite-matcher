'use client';

import { Button, Label, Separator, Slider } from '@heroui/react';
import type { DisciplineKey, SkillLevel } from '@/lib/types';
import type {
  BarPreference,
  BarPressurePreference,
  BoardType,
  FlyingStylePreference,
  KiteConstruction,
} from '@/lib/matcher';

export interface AdvisorControlValues {
  discipline: DisciplineKey;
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
}

const DISCIPLINES: Array<{ value: DisciplineKey; label: string }> = [
  { value: 'freeride', label: 'Freeride' },
  { value: 'big_air', label: 'Big Air' },
  { value: 'wave', label: 'Wave' },
  { value: 'foil', label: 'Foil' },
  { value: 'freestyle', label: 'Freestyle' },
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

export default function AdvisorControls({
  discipline,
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
}: AdvisorControlsProps) {
  return (
    <div className="space-y-4">
      <SegmentedGroup
        label="Discipline"
        value={discipline}
        options={DISCIPLINES}
        onSelect={(next) => {
          const nextBoard: BoardType =
            next === 'foil' ? 'hydrofoil' : next === 'wave' ? 'surfboard' : boardType;
          onChange({ discipline: next, boardType: nextBoard });
        }}
      />

      <div className={`grid gap-4 ${compact ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <SegmentedGroup
          label="Board"
          value={boardType}
          options={BOARDS}
          onSelect={(next) => onChange({ boardType: next })}
        />
        <SegmentedGroup
          label="Skill level"
          value={level}
          options={LEVELS}
          onSelect={(next) => onChange({ level: next })}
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
      </div>

      <Separator />

      {/* True continuums only: wind speed (kt), max budget (USD), optional rider weight (kg) */}
      <div className={`grid gap-5 ${compact ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <Slider
          minValue={10}
          maxValue={35}
          step={1}
          value={windKnots}
          onChange={(v) => onChange({ windKnots: Array.isArray(v) ? v[0] : v })}
          className="w-full"
        >
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <Label className="text-xs font-medium text-muted">Typical wind</Label>
            <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
              {() => `${windKnots} kt`}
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

        <Slider
          minValue={800}
          maxValue={5000}
          step={100}
          value={budget}
          onChange={(v) => onChange({ budget: Array.isArray(v) ? v[0] : v })}
          className="w-full"
        >
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <Label className="text-xs font-medium text-muted">Max price</Label>
            <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
              {() => (budget >= 5000 ? 'No limit' : `$${budget.toLocaleString()}`)}
            </Slider.Output>
          </div>
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
            <span>$800</span>
            <span>$5,000+</span>
          </div>
        </Slider>

        <div className={compact ? '' : 'sm:col-span-2'}>
          <Slider
            minValue={50}
            maxValue={120}
            step={1}
            value={riderWeightKg ?? 80}
            onChange={(v) => onChange({ riderWeightKg: Array.isArray(v) ? v[0] : v })}
            className="w-full"
          >
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <Label className="text-xs font-medium text-muted">
                Rider weight <span className="font-normal opacity-75">(optional, for kite sizing)</span>
              </Label>
              <div className="flex items-center gap-2">
                <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-accent">
                  {() =>
                    riderWeightKg
                      ? `${riderWeightKg} kg (${Math.round(riderWeightKg * 2.20462)} lb)`
                      : 'Not set'
                  }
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
              </div>
            </div>
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
            <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted">
              <span>50 kg</span>
              <span>85 kg</span>
              <span>120 kg</span>
            </div>
          </Slider>
        </div>
      </div>
    </div>
  );
}
