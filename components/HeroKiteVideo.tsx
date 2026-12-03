'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export default function HeroKiteVideo() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      video.pause();
      setIsPlaying(false);
      return;
    }

    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setIsPlaying(false);
      });
    }
  }, []);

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

  return (
    <div className="group relative aspect-[4/5] max-h-[380px] w-full overflow-hidden rounded-3xl border border-border bg-surface shadow-surface sm:aspect-auto sm:h-full sm:min-h-[340px] sm:max-h-[420px]">
      <video
        ref={videoRef}
        src="/videos/hero-kite-jump.mp4"
        poster="/videos/hero-kite-jump-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-label="Kitesurfer boosting a big air jump with hang time and looping the kite to land"
        className="h-full w-full object-cover object-center"
      />

      {/* Subtle vignette so overlay controls stay legible in both light and dark themes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-slate-950/25"
      />

      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
        <Link
          href="/kites/big-air"
          className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-slate-950/85"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
          Explore big air kites →
        </Link>

        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause jump video' : 'Play jump video'}
          className="grid h-8 w-8 place-items-center rounded-full bg-slate-950/65 text-white backdrop-blur-md transition-colors hover:bg-slate-950/85"
        >
          {isPlaying ? (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg className="h-3.5 w-3.5 translate-x-0.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M8 5.5v13l11-6.5-11-6.5z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
