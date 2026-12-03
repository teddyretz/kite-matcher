import HomepageParallaxHero from '@/components/HomepageParallaxHero';
import { getActiveKites, getAllKites } from '@/lib/getKites';
import type { KiteSearchItem } from '@/lib/kiteSearch';
import { sourceIndependenceLabel, sourceIndependenceTier } from '@/lib/reviewers';

export default async function Home() {
  const [kites, allKites] = await Promise.all([getActiveKites(), getAllKites()]);
  const brandCount = new Set(kites.map((k) => k.brand)).size;
  const reviewedCount = kites.filter((k) => Boolean(k.structured_review)).length;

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

  return (
    <HomepageParallaxHero
      kites={kites}
      searchItems={searchItems}
      brandCount={brandCount}
      reviewedCount={reviewedCount}
    />
  );
}
