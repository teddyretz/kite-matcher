'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { track } from '@vercel/analytics/react';
import AdvisorMatcher from '@/components/AdvisorMatcher';
import QuickKiteSearch from '@/components/QuickKiteSearch';
import type { DisciplineKey, Kite } from '@/lib/types';
import type { KiteSearchItem } from '@/lib/kiteSearch';
import type { BoardType, DisciplineSubFocus } from '@/lib/matcher';
import { useUrlSearchParams } from '@/lib/useUrlParams';

interface HomepageParallaxHeroProps {
  kites: Kite[];
  searchItems: KiteSearchItem[];
  brandCount: number;
  reviewedCount: number;
}

interface QuickPreset {
  id: string;
  label: string;
  discipline: DisciplineKey;
  focus: DisciplineSubFocus;
  board: BoardType;
  wind: number;
}

const QUICK_PRESETS: QuickPreset[] = [
  {
    id: 'freeride',
    label: 'All-Round Freeride',
    discipline: 'freeride',
    focus: 'all',
    board: 'twin-tip',
    wind: 18,
  },
  {
    id: 'big-air-boosting',
    label: 'Big Air Boosting',
    discipline: 'big_air',
    focus: 'boosting',
    board: 'twin-tip',
    wind: 24,
  },
  {
    id: 'big-air-looping',
    label: 'Big Air Looping',
    discipline: 'big_air',
    focus: 'looping',
    board: 'twin-tip',
    wind: 25,
  },
  {
    id: 'wave-foiling',
    label: 'Wave Foiling',
    discipline: 'foil',
    focus: 'wave_foil',
    board: 'hydrofoil',
    wind: 14,
  },
];

export default function HomepageParallaxHero({
  kites,
  searchItems,
  brandCount,
  reviewedCount,
}: HomepageParallaxHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoWrapRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const matcherRef = useRef<HTMLDivElement | null>(null);

  const { searchParams, setSearchParams } = useUrlSearchParams();

  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Pick optimal orientation video (16:9 desktop vs 3:4 mobile) and respect reduced-motion
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);

    if (prefersReduced) {
      return;
    }

    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const syncSource = () => {
      setVideoSrc(
        mediaQuery.matches
          ? '/videos/hero-kite-jump-wide.mp4'
          : '/videos/hero-kite-jump.mp4',
      );
    };

    syncSource();
    mediaQuery.addEventListener('change', syncSource);
    return () => mediaQuery.removeEventListener('change', syncSource);
  }, []);

  // Auto-play once source attaches
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc || reducedMotion) return;

    setVideoReady(false);
    video.load();
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    }
  }, [videoSrc, reducedMotion]);

  // Gentle scroll-linked parallax: light zoom and soft optical blur so sunset shines through liquid glass
  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const section = sectionRef.current;
      const wrap = videoWrapRef.current;
      const veil = veilRef.current;
      if (!section || !wrap || !veil) return;

      const rect = section.getBoundingClientRect();
      const viewportH = Math.max(window.innerHeight, 1);
      const scrolled = Math.max(0, -rect.top);
      const progress = Math.min(1, scrolled / (viewportH * 0.9));

      const scale = 1 + progress * 0.04;
      const blurPx = progress * 3.5;
      const veilOpacity = 0.08 + progress * 0.22;

      wrap.style.transform = `scale(${scale.toFixed(4)})`;
      wrap.style.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
      veil.style.opacity = veilOpacity.toFixed(3);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const activeDiscipline = (searchParams.get('discipline')?.replace(/-/g, '_') || 'freeride') as DisciplineKey;
  const activeFocus = (searchParams.get('focus')?.replace(/-/g, '_') || 'all') as DisciplineSubFocus;

  const applyPreset = (preset: QuickPreset) => {
    setSearchParams((next) => {
      if (preset.discipline !== 'freeride') next.set('discipline', preset.discipline);
      else next.delete('discipline');

      if (preset.focus !== 'all') next.set('focus', preset.focus);
      else next.delete('focus');

      if (preset.board !== 'twin-tip') next.set('board', preset.board);
      else next.delete('board');

      if (preset.wind !== 18) next.set('wind', String(preset.wind));
      else next.delete('wind');
    });

    track('homepage_preset_clicked', {
      preset: preset.id,
      discipline: preset.discipline,
      focus: preset.focus,
    });

    // On mobile stacked layouts, bring the updated matcher card into view cleanly
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && matcherRef.current) {
      const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';
      matcherRef.current.scrollIntoView({ behavior, block: 'nearest' });
    }
  };

  return (
    <section ref={sectionRef} className="relative border-b border-border">
      {/* Sticky full-bleed sunset backdrop */}
      <div className="sticky top-16 z-0 h-[calc(100svh-4rem)] w-full overflow-hidden bg-slate-950">
        <div
          ref={videoWrapRef}
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          {/* Instant zero-CLS poster backdrops for desktop (16:9) and mobile (3:4) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/videos/hero-kite-jump-wide-poster.jpg"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="hidden h-full w-full object-cover object-center md:block"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/videos/hero-kite-jump-poster.jpg"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="block h-full w-full object-cover object-center md:hidden"
          />

          {/* Responsive looping big-air sunset video */}
          {videoSrc && !reducedMotion && (
            <video
              ref={videoRef}
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onCanPlay={() => setVideoReady(true)}
              aria-label="Kitesurfer boosting a big air jump at sunset over the ocean"
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>

        {/* Directional readability scrim: crisp left copy while sunset glows through the liquid glass matcher */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/72 via-slate-950/38 to-slate-950/18"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/28 via-transparent to-slate-950/65"
        />

        {/* Subtle scroll-linked veil */}
        <div
          ref={veilRef}
          aria-hidden="true"
          style={{ opacity: 0.08 }}
          className="pointer-events-none absolute inset-0 bg-slate-950 will-change-[opacity]"
        />

        {/* Seamless fade into site background along the bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent"
        />
      </div>

      {/* Above-the-fold split hero: editorial intro + immediate interactive liquid-glass matcher */}
      <div className="relative z-10 -mt-[calc(100svh-4rem)]">
        <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl flex-col justify-center px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
          <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-10">
            {/* Left column: Value prop, instant kite search, quick-start presets, hairline stats */}
            <div className="lg:col-span-5">
              <h1 className="text-3xl font-bold leading-[1.06] tracking-tight text-white drop-shadow-md sm:text-4xl lg:text-[46px]">
                Specs, sizing, and honest reviews
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/90 drop-shadow-sm sm:text-base">
                Independent kite reviews, matched to how you ride.
              </p>

              <div className="mt-5 max-w-md">
                <QuickKiteSearch items={searchItems} compact />
              </div>

              {/* One-tap riding presets that update the live matcher immediately */}
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/70">
                  Quick start
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PRESETS.map((preset) => {
                    const isActive =
                      activeDiscipline === preset.discipline && activeFocus === preset.focus;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => applyPreset(preset)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'bg-white text-slate-950 shadow-md'
                            : 'liquid-glass-pill text-white/95 hover:bg-white/25'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Borderless hairline stats strip + icon-only playback toggle */}
              <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/20 pt-4">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:gap-x-7">
                  <Link href="/kites" className="group flex flex-col">
                    <strong className="text-xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-2xl">
                      {kites.length}
                    </strong>
                    <span className="text-[11px] font-medium text-white/75 transition-colors group-hover:text-white">
                      Active kites
                    </span>
                  </Link>
                  <div className="h-6 w-px bg-white/20" aria-hidden="true" />
                  <div className="flex flex-col">
                    <strong className="text-xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-2xl">
                      {brandCount}
                    </strong>
                    <span className="text-[11px] font-medium text-white/75">Brands</span>
                  </div>
                  <div className="h-6 w-px bg-white/20" aria-hidden="true" />
                  <Link href="/kites" className="group flex flex-col">
                    <strong className="text-xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-2xl">
                      {reviewedCount}
                    </strong>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-200 transition-colors group-hover:text-white">
                      Reviewed
                      <span
                        aria-hidden="true"
                        className="transition-transform group-hover:translate-x-0.5"
                      >
                        →
                      </span>
                    </span>
                  </Link>
                </div>

                {videoSrc && !reducedMotion && (
                  <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={isPlaying ? 'Pause background video' : 'Play background video'}
                    title={isPlaying ? 'Pause background video' : 'Play background video'}
                    className="liquid-glass-pill inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/25"
                  >
                    {isPlaying ? (
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <rect x="6" y="5" width="4" height="14" rx="1" />
                        <rect x="14" y="5" width="4" height="14" rx="1" />
                      </svg>
                    ) : (
                      <svg
                        className="h-3.5 w-3.5 translate-x-[1px]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M8 5.5v13l11-6.5-11-6.5z" />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Right column: Immediate above-the-fold liquid-glass Kite Matcher */}
            <div id="matcher" ref={matcherRef} className="scroll-mt-20 lg:col-span-7">
              <AdvisorMatcher kites={kites} liquidGlass compact />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
