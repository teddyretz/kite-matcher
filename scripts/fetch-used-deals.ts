/**
 * Phase 2b — Daily Shopify used-inventory feed into data/deals.json.
 *
 * Fetches public Shopify `/collections/.../products.json` feeds from vetted
 * kite shops, matches available used kites against `data/kites/*.json`
 * (strictly respecting brand, model, and variant qualifiers like SLS / D/LAB /
 * Pro / NXT / Ultra / Brainchild), and writes validated results to
 * `data/deals.json`.
 *
 * Strictly decoupled from `lib/matcher.ts` — deals never affect kite fit scores.
 *
 * Usage:
 *   npm run fetch-used-deals -- --dry-run
 *   npm run fetch-used-deals
 */
import fs from 'fs';
import path from 'path';
import { KiteSchema, type ValidatedKite } from '../lib/schema';
import { UsedDealsFeedSchema, type UsedDeal } from '../lib/usedDeals';
import { matchScore, normalize, normalizeAlnum } from '../lib/candidate-scoring';

const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data', 'kites');
const DEALS_FILE = path.join(ROOT, 'data', 'deals.json');

interface ShopifySource {
  shop: string;
  region: string;
  currency: string;
  baseUrl: string;
  collection: string;
}

const SHOPIFY_USED_SOURCES: ShopifySource[] = [
  {
    shop: 'REAL Watersports',
    region: 'US',
    currency: 'USD',
    baseUrl: 'https://www.realwatersports.com',
    collection: 'used-kites',
  },
  {
    shop: 'Windance',
    region: 'US',
    currency: 'USD',
    baseUrl: 'https://www.windance.com',
    collection: 'used-kites',
  },
  {
    shop: 'Green Hat Kiteboarding',
    region: 'US',
    currency: 'USD',
    baseUrl: 'https://greenhatkiteboarding.com',
    collection: 'used-kiteboarding-kites',
  },
  {
    shop: 'Kite Paddle Surf',
    region: 'US',
    currency: 'USD',
    baseUrl: 'https://www.kitepaddlesurf.com',
    collection: 'used-kiteboarding-gear',
  },
  {
    shop: 'Houston Kiteboarding',
    region: 'US',
    currency: 'USD',
    baseUrl: 'https://houstonkiteboarding.com',
    collection: 'used-kites',
  },
  {
    shop: 'Boardworx',
    region: 'UK',
    currency: 'GBP',
    baseUrl: 'https://www.board-worx.com',
    collection: 'second-hand-kitesurfing',
  },
];

interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  compare_at_price: string | null;
  available: boolean;
}

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  vendor: string;
  product_type: string;
  tags: string[];
  images?: Array<{ src: string }>;
  variants: ShopifyVariant[];
}

const VARIANT_QUALIFIERS: Array<{ key: string; patterns: string[] }> = [
  { key: 'dlab', patterns: [' dlab ', ' d lab '] },
  { key: 'sls', patterns: [' sls '] },
  { key: 'nxt', patterns: [' nxt '] },
  { key: 'pro', patterns: [' pro '] },
  { key: 'ultra', patterns: [' ultra '] },
  { key: 'nvision', patterns: [' nvision '] },
  { key: 'brainchild', patterns: [' brainchild '] },
  { key: 'litex', patterns: [' litex ', ' lite x '] },
];

const EXCLUDE_PRODUCT_KEYWORDS = [
  'bar',
  'board',
  'harness',
  'foil',
  'mast',
  'wing',
  'wetsuit',
  'bag',
  'pump',
  'leash',
  'strap',
  'line',
  'chicken loop',
  'trainer',
];

function detectQualifiers(text: string): Set<string> {
  const norm = ' ' + normalize(text) + ' ';
  const found = new Set<string>();
  for (const { key, patterns } of VARIANT_QUALIFIERS) {
    if (patterns.some((p) => norm.includes(p))) found.add(key);
  }
  return found;
}

function isNonKiteAccessory(title: string, productType: string): boolean {
  const combined = ` ${normalize(title)} ${normalize(productType)} `;
  if (combined.includes(' kiteboard ') || combined.includes(' twin tip ') || combined.includes(' foilboard ')) return true;
  if (combined.includes(' wing ') || combined.includes(' parawing ') || combined.includes(' wingsurfer ')) return true;
  if (combined.includes(' control bar ') || combined.includes(' sensor ') || combined.includes(' click bar ') || combined.includes(' navigator ')) {
    return true;
  }
  if (combined.includes(' harness ') || combined.includes(' strap ')) return true;
  const hasKiteWord = combined.includes(' kite ') || combined.includes(' kites ');
  if (hasKiteWord) return false;
  return EXCLUDE_PRODUCT_KEYWORDS.some((kw) => combined.includes(` ${kw} `));
}

function extractSizeM(text: string): number | null {
  const m = text.match(/\b(\d{1,2}(?:\.\d)?)\s*m2?\b/i);
  if (!m) return null;
  const val = parseFloat(m[1]);
  return val >= 2 && val <= 21 ? val : null;
}

function extractCondition(title: string): string {
  const grade = title.match(/\b([A-C][+-]?)\s+Condition\b/i);
  if (grade) return `Grade ${grade[1].toUpperCase()}`;
  const lower = title.toLowerCase();
  if (lower.includes('ex-demo') || lower.includes('demo')) return 'Ex-Demo';
  return 'Used';
}

function extractYear(text: string): number | null {
  const m = text.match(/\b(20[12]\d)\b/);
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Extracts explicit generation/version tokens (e.g. "4" in "Nexus 4", "v2" in
 * "Code V2", "2" in "XR Pro 2", "xr8" in "XR8") while ignoring kite sizes
 * ("9m", "13.5m"), dimensions ("141x42cm"), and model years ("2025").
 */
function extractVersionTokens(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/\b20[12]\d\b/g, ' ')
    .replace(/\b\d{1,2}(?:\.\d)?\s*m2?\b/g, ' ')
    .replace(/\b\d+\s*(?:cm|mm|psi|ft|in)\b/g, ' ')
    .replace(/\b\d+\s*x\s*\d+\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ');

  const tokens = new Set<string>();
  for (const tok of cleaned.split(' ')) {
    if (!tok) continue;
    // Standalone version number (e.g. "4" in "Nexus 4", "3" in "Section 3")
    if (/^\d{1,2}$/.test(tok)) {
      tokens.add(`v${tok}`);
      continue;
    }
    // Explicit v-prefixed version (e.g. "v2", "v10")
    if (/^v\d{1,2}$/.test(tok)) {
      tokens.add(tok);
      continue;
    }
    // Embedded version suffix on model name (e.g. "xr8", "xr6", "gts6")
    const embedded = tok.match(/^([a-z]{2,})(\d{1,2})$/);
    if (embedded) {
      tokens.add(tok);
    }
  }
  return tokens;
}

function loadAllKites(): ValidatedKite[] {
  return fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => KiteSchema.parse(JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf-8'))));
}

function matchProductToKite(
  product: ShopifyProduct,
  price: number,
  kites: ValidatedKite[],
): ValidatedKite | null {
  const combined = `${product.vendor} ${product.title}`;
  const combinedAlnum = normalizeAlnum(combined);
  const titleQuals = detectQualifiers(product.title);
  const titleYear = extractYear(product.title);
  const titleVersions = extractVersionTokens(product.title);

  let best: { kite: ValidatedKite; score: number } | null = null;

  for (const kite of kites) {
    if (!combinedAlnum.includes(normalizeAlnum(kite.brand))) continue;
    if (titleYear !== null && titleYear !== kite.year) continue;

    // Sanity floor: a $44 listing is an ancient beater or spare part, not a 2025+ kite.
    if (price < kite.price_new * 0.15) continue;

    // Require symmetric qualifier match so a standard kite never matches SLS/D/LAB/Pro/etc.
    const kiteQuals = detectQualifiers(kite.model);
    let qualMismatch = false;
    for (const q of titleQuals) {
      if (!kiteQuals.has(q)) qualMismatch = true;
    }
    for (const q of kiteQuals) {
      if (!titleQuals.has(q)) qualMismatch = true;
    }
    if (qualMismatch) continue;

    // Require exact generation/version token match so Nexus 3 never matches Nexus 4
    // and XR6 never matches XR8.
    const kiteVersions = extractVersionTokens(kite.model);
    let versionMismatch = false;
    for (const v of kiteVersions) {
      if (!titleVersions.has(v)) versionMismatch = true;
    }
    for (const v of titleVersions) {
      if (!kiteVersions.has(v)) versionMismatch = true;
    }
    if (versionMismatch) continue;

    // Long-running unversioned model names (e.g. "Switchblade", "Drifter", "RPM",
    // "Reach", "Orbit", "Neo") span 10+ model years, so require an explicit year
    // in the listing title unless the kite model itself has a version or special
    // construction qualifier (like "Nexus 4", "UFO V3", "Pace Pro", "Evo D/LAB").
    if (titleYear === null && kiteVersions.size === 0 && kiteQuals.size === 0) {
      // Allow modern models launched recently (e.g. Core Pace) only if price is clearly recent-gen (>= 45% MSRP).
      if (price < kite.price_new * 0.45) continue;
    }

    const score = matchScore(kite, {
      id: String(product.id),
      title: combined,
      url: '',
      channel: product.vendor,
    });

    if (score >= 60) {
      if (!best || score > best.score || (score === best.score && kite.year > best.kite.year)) {
        best = { kite, score };
      }
    }
  }

  return best?.kite ?? null;
}

async function fetchCollectionProducts(source: ShopifySource): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  for (let page = 1; page <= 4; page++) {
    const url = `${source.baseUrl}/collections/${source.collection}/products.json?limit=250&page=${page}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'FindMyKite-DealsBot/1.0 (+https://findmykite.com)' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${url}`);
    }
    const body = (await res.json()) as { products?: ShopifyProduct[] };
    const batch = body.products ?? [];
    products.push(...batch);
    if (batch.length < 250) break;
  }
  return products;
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const kites = loadAllKites();
  const fetchedAt = new Date().toISOString();
  const deals: UsedDeal[] = [];
  const activeSources: string[] = [];

  for (const source of SHOPIFY_USED_SOURCES) {
    console.log(`Fetching ${source.shop} (${source.collection})…`);
    let products: ShopifyProduct[];
    try {
      products = await fetchCollectionProducts(source);
    } catch (err) {
      console.warn(`  ✗ Skipped ${source.shop}: ${err instanceof Error ? err.message : err}`);
      continue;
    }
    activeSources.push(source.shop);
    let matchedCount = 0;

    for (const product of products) {
      if (isNonKiteAccessory(product.title, product.product_type)) continue;
      const availableVariant = product.variants.find((v) => v.available);
      if (!availableVariant) continue;

      const price = parseFloat(availableVariant.price);
      if (!Number.isFinite(price) || price <= 0) continue;

      const kite = matchProductToKite(product, price, kites);
      if (!kite) continue;

      const compareAt = availableVariant.compare_at_price
        ? parseFloat(availableVariant.compare_at_price)
        : null;

      deals.push({
        id: `${source.shop.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${product.id}`,
        kite_slug: kite.slug,
        shop: source.shop,
        region: source.region,
        title: product.title.trim(),
        url: `${source.baseUrl}/products/${product.handle}`,
        price,
        currency: source.currency,
        compare_at_price: compareAt && compareAt > price ? compareAt : null,
        size_m: extractSizeM(`${product.title} ${availableVariant.title}`),
        condition: extractCondition(product.title),
        image: product.images?.[0]?.src ?? null,
        in_stock: true,
        fetched_at: fetchedAt,
      });
      matchedCount++;
    }
    console.log(`  Found ${products.length} listing(s), matched ${matchedCount} catalog kite(s)`);
  }

  const payload = UsedDealsFeedSchema.parse({
    updated_at: fetchedAt,
    sources: activeSources,
    deals: deals.sort((a, b) => a.kite_slug.localeCompare(b.kite_slug) || a.price - b.price),
  });

  console.log(`\nTotal matched deals: ${payload.deals.length} across ${activeSources.length} source(s)`);
  if (dryRun) {
    for (const d of payload.deals.slice(0, 15)) {
      console.log(`  [${d.kite_slug}] ${d.shop}: ${d.title} — ${d.currency} ${d.price}`);
    }
    console.log('Dry run complete — data/deals.json not modified.');
    return;
  }

  fs.writeFileSync(DEALS_FILE, JSON.stringify(payload, null, 2) + '\n');
  console.log(`✓ Wrote ${payload.deals.length} deal(s) to data/deals.json`);
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
