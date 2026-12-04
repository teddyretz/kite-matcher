import fs from 'fs'
import path from 'path'

import Anthropic from '@anthropic-ai/sdk'
import { KiteSchema, type ValidatedKite } from '../lib/schema'
import { reviewerForChannel } from '../lib/reviewers'

type YouTubeReview = Extract<ValidatedKite['reviews'][number], { source: 'youtube' }>
type StructuredReview = NonNullable<ValidatedKite['structured_review']>

const MODEL = 'claude-sonnet-4-6'
const MAX_TOKENS = 3072
const ROOT = path.resolve(__dirname, '..')
const DATA_DIR = path.join(ROOT, 'data', 'kites')

const SYSTEM_PROMPT = `You are a kitesurfer summarizing YouTube kite reviews for findmykite.com. Given one or more review transcripts for a single kite, return TWO outputs in one JSON response:

1. \`review\`: a consolidated take across all non-brand transcripts.
2. \`videos\`: a per-source summary and 0-5 score for each individual reviewer.

Voice & rules (follows .agents/skills/humanizer/SKILL.md):
- Write like a kiter talking at the beach, not a brochure or a chatbot. Vary sentence length.
- State points directly. Avoid "not X, but Y" / "not just X, it's Y" contrasts unless correcting a real misconception from the transcript.
- No one-line dramatic closers, "Overall..." / "Ultimately..." restatements, staged run-ups ("here's the thing", "let's be honest"), or faux-deep filler ("at its core", "what really matters").
- Never use em dashes ("—") or spaced dashes as clause connectors. Use periods, commas, colons, or parentheses instead. Use straight quotes ("..."), not curly quotes.
- Don't force lists into threes when one or two concrete points are the real story.
- Use simple verbs (is, are, has) instead of inflated verbs (serves as, stands as, boasts, features, represents, delivers, showcases, highlights, underscores, elevates, unlocks).
- Skip stock AI / sales words: additionally, crucial, delve, enduring, enhance, groundbreaking, interplay, intricate, key (adjective), landscape, meticulous, pivotal, renowned, robust (figurative), seamless, effortless, game-changer, dialed in, testament, valuable, vibrant.
- Avoid shallow "-ing" tails bolted onto facts ("contributing to a smoother feel", "ensuring predictable landings"). State the fact plainly.
- Be honest. Keep real drawbacks and caveats. Reviewers hedge; state the downside plainly.
- Ground every claim in the transcripts. Do not invent specs, wind numbers, or pros/cons that aren't in the transcripts.
- If two reviewers disagree, note the difference or favor the more specific on-water observation.
- Write clean prose, not spoken filler. No "welcome back to the channel" or "the reviewer noted that".

Field guide for \`review\`:
- rating: number 0-5, one decimal. Use the full spread honestly (do not default to 4.2-4.3): 4.8-5.0 = class benchmark, 4.4-4.7 = standout, 3.9-4.3 = solid with trade-offs, 3.4-3.8 = mixed or niche, <=3.3 = clearly flawed.
- summary: 2-3 plain sentences covering how the kite flies, its main strength, and its main trade-off. End on the last concrete fact.
- pros: 3-6 specific strengths backed by the transcripts.
- cons: 2-5 honest weaknesses or trade-offs raised by reviewers.
- best_for: one clear sentence on who will enjoy this kite.
- not_for: one clear sentence on who should skip it.
- rec_blurb: one short, specific sentence (max ~18 words) for card display.
- sources: exact reviewer NAMES that contributed (e.g. "Jason Montreal", "Kitemana", "MACkite"). Name only, no channel suffixes.
- category_scores: 1.0-10.0 scores (one decimal) across 7 categories modeled on Jason Montreal's benchmark scale (where 9.5+ = class benchmark like Evo D/LAB boost or Code NXT confidence, 8.0-8.9 = strong, 6.5-7.9 = serviceable with compromises, <6.5 = weak fit for that use):
  - boosting: vertical lift, peak height, takeoff sweet spot
  - hangtime: float, glide, board-off time, landing softness
  - looping: turn speed, yank control, catch reliability
  - confidence: gust stability, predictability, progression ease
  - low_end: light-wind grunt, upwind drive, usable wind window
  - freeride: daily cruising comfort, depower feel, all-round versatility
  - wave_drift: down-the-line drift, slack-line stability, surf turning
- scorecard_source: "jason-montreal" if Jason Montreal is among the contributing sources, otherwise "review-inferred".

Field guide for each \`videos\` entry:
- video_id: the EXACT video_id string from the source header ("[video_id: ...]").
- rating: number 0-5, one decimal, reflecting how positively THIS reviewer rated or spoke about the kite.
- summary: 2-3 plain sentences (max ~60 words) on what THIS reviewer said: main takeaway, what stood out, and what they criticized.`

const SCHEMA = {
  type: 'object' as const,
  additionalProperties: false,
  required: ['review', 'videos'],
  properties: {
    review: {
      type: 'object' as const,
      additionalProperties: false,
      required: [
        'rating',
        'summary',
        'pros',
        'cons',
        'best_for',
        'not_for',
        'rec_blurb',
        'sources',
        'category_scores',
        'scorecard_source',
      ],
      properties: {
        rating: { type: 'number' as const },
        summary: { type: 'string' as const },
        pros: { type: 'array' as const, items: { type: 'string' as const } },
        cons: { type: 'array' as const, items: { type: 'string' as const } },
        best_for: { type: 'string' as const },
        not_for: { type: 'string' as const },
        rec_blurb: { type: 'string' as const },
        sources: { type: 'array' as const, items: { type: 'string' as const } },
        scorecard_source: {
          type: 'string' as const,
          enum: ['jason-montreal', 'review-inferred'],
        },
        category_scores: {
          type: 'object' as const,
          additionalProperties: false,
          required: [
            'boosting',
            'hangtime',
            'looping',
            'confidence',
            'low_end',
            'freeride',
            'wave_drift',
          ],
          properties: {
            boosting: { type: 'number' as const },
            hangtime: { type: 'number' as const },
            looping: { type: 'number' as const },
            confidence: { type: 'number' as const },
            low_end: { type: 'number' as const },
            freeride: { type: 'number' as const },
            wave_drift: { type: 'number' as const },
          },
        },
      },
    },
    videos: {
      type: 'array' as const,
      items: {
        type: 'object' as const,
        additionalProperties: false,
        required: ['video_id', 'rating', 'summary'],
        properties: {
          video_id: { type: 'string' as const },
          rating: { type: 'number' as const },
          summary: { type: 'string' as const },
        },
      },
    },
  },
}

interface LlmOutput {
  review: StructuredReview
  videos: Array<{ video_id: string; rating: number; summary: string }>
}

function loadAllKites(): ValidatedKite[] {
  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json')).sort()
  return files.map((f) => {
    const raw = fs.readFileSync(path.join(DATA_DIR, f), 'utf-8')
    const parsed = KiteSchema.parse(JSON.parse(raw))
    return parsed
  })
}

function writeKite(kite: ValidatedKite) {
  const file = path.join(DATA_DIR, `${kite.slug}.json`)
  fs.writeFileSync(file, JSON.stringify(kite, null, 2) + '\n')
}

function buildUserPrompt(kite: ValidatedKite, transcripts: YouTubeReview[]): string {
  const ds = kite.discipline_scores
  const header = `Kite: ${kite.brand} ${kite.model} ${kite.year}
Category: ${kite.summary}
Disciplines (0-100): freeride=${ds.freeride}, big_air=${ds.big_air}, wave=${ds.wave}, foil=${ds.foil}, freestyle=${ds.freestyle}
Shape & feel: canopy_shape=${kite.canopy_shape}, aspect_ratio=${kite.aspect_ratio}, bar_pressure=${kite.bar_pressure}, flying_style=${kite.flying_style}
Tags: ${kite.style_tags.join(', ')}

Review transcripts follow. Produce both a consolidated \`review\` and a per-source \`videos\` summary array (one entry per source, keyed by video_id).
`
  const bodies = transcripts
    .map(
      (r, i) =>
        `\n=== Source ${i + 1}: ${r.reviewer}${r.video_title ? ` — "${r.video_title}"` : ''} [video_id: ${r.video_id}] ===\n${r.full_transcript ?? ''}`,
    )
    .join('\n')
  return header + bodies
}

async function generateStructuredReview(
  client: Anthropic,
  kite: ValidatedKite,
  transcripts: YouTubeReview[],
): Promise<LlmOutput> {
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: buildUserPrompt(kite, transcripts) }],
    output_config: {
      format: { type: 'json_schema', schema: SCHEMA },
    },
  } as unknown as Anthropic.MessageCreateParamsNonStreaming)

  const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === 'text')
  if (!textBlock) throw new Error('No text block in response')
  return JSON.parse(textBlock.text) as LlmOutput
}

function parseArgs(argv: string[]) {
  const args: { slug?: string; overwrite: boolean; dryRun: boolean; limit?: number } = {
    overwrite: false,
    dryRun: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--slug' && argv[i + 1]) args.slug = argv[++i]
    else if (a === '--overwrite') args.overwrite = true
    else if (a === '--dry-run') args.dryRun = true
    else if (a === '--limit' && argv[i + 1]) args.limit = parseInt(argv[++i], 10)
  }
  return args
}

const COMMA_STARTS =
  /^(especially|even|particularly|specifically|mainly|mostly|including|like|such as|making|letting|giving|allowing|leaving|helping|resulting|meaning|contributing|noticeably|marginally|slightly|well|best|built|designed|aimed|ideal|great|solid|fast|light|smooth|predictable|softer|cleaner|more|less|very|pretty|quite|a |an |not |no |with |without |for |in |on |at |over |just |still |though|although|whereas|while|which|where|when|so |and |or |but |plus |up |down |as )/i

const SENTENCE_STARTS =
  /^(this |it |it's |they |they're |you |you'll |you're |the |both |there |there's |he |she |we |if |get |take |don't |do not |riders |beginners |advanced |progressing |sloppy )/i

function stripEmDashes(text: string): string {
  if (!text) return text

  let out = text
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")

  if (!out.includes('—')) return out

  out = out.replace(/\s*—\s*([^—.!?]+?)\s*—(\s*)/g, (_, inner: string, trail: string) => {
    return ` (${inner.trim()})${trail}`
  })
  out = out.replace(/\)\s+([,.;:!?])/g, ')$1')
  out = out.replace(/\)\s+(which|but|though)\b/g, '), $1')

  while (out.includes('—')) {
    const idx = out.indexOf('—')
    const before = out.slice(0, idx).replace(/\s+$/, '')
    const after = out.slice(idx + 1).replace(/^\s+/, '')
    if (!after) {
      out = before
      break
    }
    if (COMMA_STARTS.test(after)) {
      out = `${before}, ${after}`
    } else if (/[.!?]$/.test(after) && SENTENCE_STARTS.test(after) && /^[a-z]/.test(after)) {
      out = `${before}. ${after[0].toUpperCase()}${after.slice(1)}`
    } else {
      out = `${before}: ${after}`
    }
  }
  return out
}

function sanitizeReviewOutput(review: StructuredReview): StructuredReview {
  return {
    ...review,
    summary: stripEmDashes(review.summary),
    pros: review.pros.map(stripEmDashes),
    cons: review.cons.map(stripEmDashes),
    best_for: stripEmDashes(review.best_for),
    not_for: stripEmDashes(review.not_for),
    rec_blurb: stripEmDashes(review.rec_blurb),
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY is not set. Add it to .env.local.')
    process.exit(1)
  }

  const client = new Anthropic()
  const allKites = loadAllKites()
  const filtered = args.slug ? allKites.filter((k) => k.slug === args.slug) : allKites

  const targets = filtered.filter((k) => {
    const hasTranscript = k.reviews.some(
      (r) =>
        r.source === 'youtube' &&
        r.full_transcript &&
        r.full_transcript.length > 200 &&
        reviewerForChannel(r.channel_url)?.type !== 'brand',
    )
    const hasStructured = !!k.structured_review && typeof k.structured_review.rating === 'number'
    return hasTranscript && (args.overwrite || !hasStructured)
  })

  const batch = args.limit ? targets.slice(0, args.limit) : targets
  console.log(
    `Found ${targets.length} kite(s) to process${args.limit ? ` (processing ${batch.length})` : ''}${args.dryRun ? ' (DRY RUN)' : ''}`,
  )

  let ok = 0
  let failed = 0
  for (const kite of batch) {
    const transcripts = kite.reviews.filter(
      (r): r is YouTubeReview =>
        r.source === 'youtube' &&
        !!r.full_transcript &&
        reviewerForChannel(r.channel_url)?.type !== 'brand',
    )
    console.log(`\n[${ok + failed + 1}/${batch.length}] ${kite.slug}: ${transcripts.length} transcript(s)`)
    try {
      const { review: rawReview, videos } = await generateStructuredReview(client, kite, transcripts)
      const review = sanitizeReviewOutput(rawReview)
      console.log(
        `  rating: ${review.rating} | pros: ${review.pros.length} | cons: ${review.cons.length} | sources: ${review.sources.join(', ')}`,
      )
      console.log(`  blurb: ${review.rec_blurb}`)
      const videoById = new Map(videos.map((v) => [v.video_id, v]))
      const matched = transcripts.filter((t) => videoById.has(t.video_id)).length
      console.log(`  per-video summaries & ratings: ${matched}/${transcripts.length} matched by video_id`)
      if (!args.dryRun) {
        const updatedReviews = kite.reviews.map((r) => {
          if (r.source !== 'youtube') return r
          const v = videoById.get(r.video_id)
          if (!v) return r
          const clampedRating = Math.round(Math.max(0, Math.min(5, v.rating)) * 10) / 10
          return { ...r, summary: stripEmDashes(v.summary), rating: clampedRating }
        })
        writeKite({ ...kite, structured_review: review, reviews: updatedReviews })
        console.log(`  ✓ written to data/kites/${kite.slug}.json`)
      }
      ok++
    } catch (err) {
      failed++
      console.error(`  ✗ failed:`, err instanceof Error ? err.message : err)
    }
  }

  console.log(`\nDone. Succeeded: ${ok}, Failed: ${failed}`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((err) => {
  console.error('Fatal:', err)
  process.exit(1)
})
