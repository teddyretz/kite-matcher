'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

const URL_SYNC_EVENT = 'fmk:url-params-change';

/**
 * Updates the browser URL query string without triggering a full navigation or
 * Next.js Suspense bailout, and notifies all mounted subscribers immediately.
 */
export function replaceUrlParams(next: URLSearchParams) {
  if (typeof window === 'undefined') return;
  const qs = next.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl !== currentUrl) {
    window.history.replaceState(window.history.state, '', nextUrl);
    window.dispatchEvent(new Event(URL_SYNC_EVENT));
  }
}

/**
 * SSR-safe URLSearchParams hook.
 *
 * Unlike Next.js `useSearchParams()`, this never triggers a static-generation
 * Suspense bailout ("Loading..."), so /kites, /compare, /deals, and / render
 * complete crawlable HTML on the server and hydrate URL query params on mount.
 */
export function useUrlSearchParams(): {
  searchParams: URLSearchParams;
  hydrated: boolean;
  setSearchParams: (updater: (next: URLSearchParams) => void) => void;
  clearSearchParams: () => void;
} {
  const [search, setSearch] = useState('');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => setSearch(window.location.search);
    sync();
    setHydrated(true);
    window.addEventListener('popstate', sync);
    window.addEventListener(URL_SYNC_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(URL_SYNC_EVENT, sync);
    };
  }, []);

  const searchParams = useMemo(() => new URLSearchParams(search), [search]);

  const setSearchParams = useCallback((updater: (next: URLSearchParams) => void) => {
    if (typeof window === 'undefined') return;
    const next = new URLSearchParams(window.location.search);
    updater(next);
    replaceUrlParams(next);
  }, []);

  const clearSearchParams = useCallback(() => {
    replaceUrlParams(new URLSearchParams());
  }, []);

  return { searchParams, hydrated, setSearchParams, clearSearchParams };
}
