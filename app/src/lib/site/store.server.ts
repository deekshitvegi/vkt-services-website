/* Server-side store for the site structure (nav + pages).
 *
 * Mirrors lib/admin/store.server.ts deliberately: same filesystem-JSON
 * approach, same "read whole doc, mutate, write whole doc" shape. The document
 * is small (tens of KB at most) and writes are rare and human-paced, so the
 * simplicity is worth more than incremental updates.
 *
 * Backend: app/data/site.json. On Hostinger this is a plain file on disk, which
 * is the deployment target; if this ever moves to a Worker, swap the two IO
 * helpers for a D1/KV binding and nothing above them changes.
 */
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

import {
  DEFAULT_NAV,
  RESERVED_SLUGS,
  SITE_DOC_VERSION,
  type NavItem,
  type Page,
  type SiteDoc,
} from "./schema";

function docPath(): string {
  return path.resolve(process.cwd(), "data", "site.json");
}

function emptyDoc(): SiteDoc {
  return { version: SITE_DOC_VERSION, nav: [...DEFAULT_NAV], pages: [], content: {} };
}

export async function readSite(): Promise<SiteDoc> {
  try {
    const raw = await fs.readFile(docPath(), "utf8");
    const parsed = JSON.parse(raw) as Partial<SiteDoc>;
    if (Array.isArray(parsed.nav) && Array.isArray(parsed.pages)) {
      return {
        version: parsed.version ?? SITE_DOC_VERSION,
        nav: parsed.nav,
        pages: parsed.pages,
        content: parsed.content ?? {},
      };
    }
  } catch {
    /* missing or corrupt -> fall back to the shipped defaults */
  }
  return emptyDoc();
}

async function writeSite(doc: SiteDoc): Promise<void> {
  const p = docPath();
  await fs.mkdir(path.dirname(p), { recursive: true });
  // Write to a temp file and rename: a half-written site.json would take the
  // whole site's navigation down, and rename is atomic on the same volume.
  const tmp = `${p}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(doc, null, 2), "utf8");
  await fs.rename(tmp, p);
}

/* ------------------------------- navigation ------------------------------ */

export async function getNav(): Promise<NavItem[]> {
  return (await readSite()).nav;
}

/** Replaces the whole nav — the editor always sends the full ordered list, so
 *  reordering, renaming and deleting are one operation and cannot half-apply. */
export async function setNav(nav: NavItem[]): Promise<NavItem[]> {
  const clean = nav
    .filter((n) => n && typeof n.label === "string" && typeof n.href === "string")
    .map((n) => ({
      id: String(n.id || "").trim() || `nav_${Math.random().toString(36).slice(2, 9)}`,
      label: n.label.trim().slice(0, 40),
      href: n.href.trim().slice(0, 200),
      ...(n.hidden ? { hidden: true } : {}),
    }));
  const doc = await readSite();
  doc.nav = clean;
  await writeSite(doc);
  return clean;
}

/* --------------------------------- pages --------------------------------- */

export async function listPages(): Promise<Page[]> {
  return (await readSite()).pages;
}

export async function getPage(slug: string): Promise<Page | null> {
  const doc = await readSite();
  return doc.pages.find((p) => p.slug === slug) ?? null;
}

export type SaveResult = { ok: true; page: Page } | { ok: false; error: string };

export async function savePage(page: Page): Promise<SaveResult> {
  const slug = String(page.slug || "").trim();
  if (!slug) return { ok: false, error: "A page needs a slug." };
  if (RESERVED_SLUGS.has(slug)) {
    return { ok: false, error: `"/${slug}" is a built-in route and cannot be used.` };
  }
  const doc = await readSite();
  const next: Page = {
    slug,
    title: String(page.title || "").trim().slice(0, 120) || slug,
    description: page.description?.trim().slice(0, 300),
    blocks: Array.isArray(page.blocks) ? page.blocks : [],
    published: page.published !== false,
  };
  const i = doc.pages.findIndex((p) => p.slug === slug);
  if (i >= 0) doc.pages[i] = next;
  else doc.pages.push(next);
  await writeSite(doc);
  return { ok: true, page: next };
}

export async function deletePage(slug: string): Promise<void> {
  const doc = await readSite();
  doc.pages = doc.pages.filter((p) => p.slug !== slug);
  await writeSite(doc);
}


/* ---------------------------- content overrides --------------------------- */

export async function getContent(): Promise<Record<string, string>> {
  return (await readSite()).content ?? {};
}

/** Merges a partial patch of key -> value into the stored overrides.
 *
 * A patch rather than a whole-map replace, because the editor edits one field
 * at a time and two people (or two tabs) editing different strings should not
 * clobber each other. An empty or whitespace value DELETES the key, which is
 * how "revert to the shipped wording" is expressed - storing "" would blank the
 * text on the live site instead. */
export async function patchContent(
  patch: Record<string, string>,
): Promise<Record<string, string>> {
  const doc = await readSite();
  const content = { ...(doc.content ?? {}) };
  for (const [k, v] of Object.entries(patch)) {
    const key = String(k).slice(0, 120);
    const val = typeof v === "string" ? v.slice(0, 4000) : "";
    if (val.trim()) content[key] = val;
    else delete content[key];
  }
  doc.content = content;
  await writeSite(doc);
  return content;
}
