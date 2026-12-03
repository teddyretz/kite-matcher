import type { SourceIndependenceTier } from './reviewers';

export interface KiteSearchItem {
  slug: string;
  brand: string;
  model: string;
  year: number;
  rating: number | null;
  sourceCount: number;
  independenceLabel: string | null;
  independenceTier: SourceIndependenceTier | null;
}

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[/\-_]+/g, ' ')
    .replace(/[^a-z0-9\s.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collapseAlnum(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/**
 * Matches a user query against kite brand, model, year, and slug.
 * Every whitespace-separated token in the query must match either the
 * normalized text or collapsed alphanumeric string (so "dlab" matches "D/LAB"
 * and "fone" matches "F-One").
 */
export function searchKites(items: KiteSearchItem[], rawQuery: string, limit = 8): KiteSearchItem[] {
  const normQuery = normalizeSearchText(rawQuery);
  if (!normQuery) return [];

  const tokens = normQuery.split(' ').filter(Boolean);
  const collapsedQuery = collapseAlnum(rawQuery);

  const scored: Array<{ item: KiteSearchItem; score: number }> = [];

  for (const item of items) {
    const fullLabel = `${item.brand} ${item.model} ${item.year}`;
    const normFull = normalizeSearchText(fullLabel);
    const normModel = normalizeSearchText(item.model);
    const collapsedFull = collapseAlnum(fullLabel);
    const collapsedModel = collapseAlnum(item.model);

    const allTokensMatch = tokens.every((tok) => {
      const collapsedTok = collapseAlnum(tok);
      return (
        normFull.includes(tok) ||
        (collapsedTok.length >= 2 && collapsedFull.includes(collapsedTok))
      );
    });

    if (!allTokensMatch) continue;

    let score = 0;
    if (normModel === normQuery || collapsedModel === collapsedQuery) score += 100;
    else if (normModel.startsWith(normQuery) || collapsedModel.startsWith(collapsedQuery)) score += 70;
    else if (normFull.startsWith(normQuery)) score += 55;
    else if (normModel.includes(normQuery)) score += 40;
    else score += 20;

    // Prioritize kites with aggregated reviews on equal text relevance
    if (item.rating !== null) score += 12;
    score += Math.min(item.sourceCount, 4) * 2;

    scored.push({ item, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.item.year !== a.item.year) return b.item.year - a.item.year;
    return `${a.item.brand} ${a.item.model}`.localeCompare(`${b.item.brand} ${b.item.model}`);
  });

  return scored.slice(0, limit).map((s) => s.item);
}
