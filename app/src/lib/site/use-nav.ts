/* Header navigation, read from the store with the shipped list as the fallback.
 *
 * Why a hook and not a loader: the nav renders inside <Nav>, which sits in the
 * root layout on every route including the ones that are statically rendered.
 * Fetching here keeps the nav a client concern and means editing it in
 * /fullyeditmode does NOT require a rebuild or a route revalidation.
 *
 * DEFAULT_NAV is the fallback rather than an empty array on purpose: if the
 * store is missing, unreachable, or the request fails, the site still has a
 * working header instead of a bare bar. A broken fetch should degrade to the
 * shipped navigation, never to no navigation.
 */
import { useEffect, useState } from "react";

import { DEFAULT_NAV, type NavItem } from "./schema";

let cached: NavItem[] | null = null;
let inflight: Promise<NavItem[]> | null = null;

async function loadNav(): Promise<NavItem[]> {
  if (cached) return cached;
  if (!inflight) {
    inflight = fetch("/api/site")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((d: { nav?: NavItem[] }) => {
        cached = Array.isArray(d.nav) && d.nav.length ? d.nav : DEFAULT_NAV;
        return cached;
      })
      .catch(() => {
        cached = DEFAULT_NAV;
        return cached;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Clears the module cache so an edit shows up without a reload. */
export function invalidateNav(): void {
  cached = null;
}

export function useNav(): NavItem[] {
  // Start from the shipped list so the first paint has a full header and the
  // bar does not visibly pop in once the fetch resolves.
  const [nav, setNav] = useState<NavItem[]>(cached ?? DEFAULT_NAV);

  useEffect(() => {
    let alive = true;
    loadNav().then((n) => {
      if (alive) setNav(n);
    });
    return () => {
      alive = false;
    };
  }, []);

  return nav;
}
