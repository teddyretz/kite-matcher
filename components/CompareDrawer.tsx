'use client';

import Link from 'next/link';
import { track } from '@vercel/analytics';
import { Button, Chip, Surface } from '@heroui/react';
import { useCompare } from './CompareContext';

export default function CompareDrawer() {
  const { compareKites, removeFromCompare, clearCompare, allKites, kitesLoading } = useCompare();

  if (compareKites.length === 0) return null;

  const matched = new Map(allKites.map((k) => [k.slug, k]));
  const pills = compareKites.map((slug) => ({ slug, kite: matched.get(slug) }));
  const hasUnresolved = pills.some((p) => !p.kite);

  return (
    <Surface
      variant="default"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface/95 shadow-xl backdrop-blur-md animate-slide-up"
      role="region"
      aria-label="Compare drawer"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-3">
        <span className="shrink-0 text-xs font-semibold text-foreground sm:text-sm">
          <span className="hidden sm:inline">Compare </span>({compareKites.length}/3)
        </span>
        <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto sm:gap-2">
          {pills.map(({ slug, kite }) =>
            kite ? (
              <Chip key={slug} variant="soft" color="accent" size="md" className="shrink-0 gap-1.5">
                <span className="whitespace-nowrap font-medium">
                  {kite.brand} {kite.model}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(slug)}
                  className="ml-0.5 rounded-full px-1 leading-none opacity-75 transition-opacity hover:opacity-100"
                  aria-label={`Remove ${kite.model} from compare`}
                >
                  &times;
                </button>
              </Chip>
            ) : (
              <Chip
                key={slug}
                variant="soft"
                color="default"
                size="md"
                className="shrink-0 animate-pulse gap-1.5"
                aria-busy={kitesLoading || undefined}
              >
                <span className="whitespace-nowrap font-medium">{kitesLoading ? 'Loading…' : slug}</span>
                {!kitesLoading && (
                  <button
                    type="button"
                    onClick={() => removeFromCompare(slug)}
                    className="ml-0.5 rounded-full px-1 leading-none opacity-75 hover:opacity-100"
                    aria-label={`Remove ${slug} from compare`}
                  >
                    &times;
                  </button>
                )}
              </Chip>
            ),
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button size="sm" variant="ghost" onPress={clearCompare}>
            Clear
          </Button>
          <Link
            href={`/compare?kites=${compareKites.join(',')}`}
            onClick={() => track('compare_opened', { kite_count: compareKites.length })}
            aria-disabled={hasUnresolved && kitesLoading}
            className={`button button--primary button--sm whitespace-nowrap ${
              hasUnresolved && kitesLoading ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            Compare ({compareKites.length}) →
          </Link>
        </div>
      </div>
    </Surface>
  );
}
