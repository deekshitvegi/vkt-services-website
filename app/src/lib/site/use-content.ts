/* Reads editable copy for the hand-built pages.
 *
 * useContent("home.stage1.title") returns the stored override if one exists,
 * otherwise the shipped wording from the registry. Components therefore always
 * render something sensible: an empty store, a failed request, or a key nobody
 * has touched all resolve to the original copy.
 *
 * The overrides ride along on /api/site, which the header already fetches on
 * every page, so this adds no extra request. One module-level cache and one
 * in-flight promise are shared by every caller, so a page with thirty editable
 * strings still makes a single fetch.
 */
import { useEffect, useState } from "react";

import { contentFallback } from "./content-registry";

type ContentMap = Record<string, string>;

let cached: ContentMap | null = null;
let inflight: Promise<ContentMap> | null = null;
const listeners = new Set<() => void>();

async function loadContent(): Promise<ContentMap> {
  if (cached) return cached;
  if (!inflight) {
    inflight = fetch("/api/site")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((d: { content?: ContentMap }) => {
        cached = d.content ?? {};
        return cached;
      })
      .catch(() => {
        // Fall back to shipped copy rather than blanking the page.
        cached = {};
        return cached;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Drops the cache and re-renders every subscriber, so an edit made in the
 *  editor shows up in the live preview without a reload. */
export function invalidateContent(): void {
  cached = null;
  for (const fn of listeners) fn();
}

export function useContent(key: string): string {
  const [, bump] = useState(0);
  const [map, setMap] = useState<ContentMap | null>(cached);

  useEffect(() => {
    let alive = true;
    const rerender = () => {
      if (!alive) return;
      setMap(null);
      void loadContent().then((m) => alive && setMap(m));
      bump((n) => n + 1);
    };
    listeners.add(rerender);
    void loadContent().then((m) => alive && setMap(m));
    return () => {
      alive = false;
      listeners.delete(rerender);
    };
  }, []);

  const override = map?.[key];
  return override && override.trim() ? override : contentFallback(key);
}

/** Non-reactive read, for places that already have the map in hand. */
export function contentValue(map: ContentMap | null | undefined, key: string): string {
  const v = map?.[key];
  return v && v.trim() ? v : contentFallback(key);
}
