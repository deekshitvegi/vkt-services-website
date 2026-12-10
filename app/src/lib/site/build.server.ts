/* Builds a page from a plain-English brief, using Gemini.
 *
 * The safety property that makes this worth doing: the model NEVER produces
 * markup, CSS, colour or layout. It produces block JSON, and every field is
 * re-typed and clamped here before it reaches the store. A hallucinated block
 * type, an injected <script>, a 40,000-character paragraph or a missing field
 * all fail closed - the worst case is a badly ARRANGED page made of the site's
 * own components, never a broken or off-brand one.
 *
 * That is why the block vocabulary is deliberately small. A freeform "generate
 * HTML" endpoint would be far more capable and completely unsafe here.
 */
import process from "node:process";

import { newId, type Block, type Card, type Page } from "./schema";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

function geminiKey(): string {
  const k = process.env.GEMINI_API_KEY;
  if (!k || k.length < 20 || k === "PLACEHOLDER_API_KEY") {
    throw new Error(
      "Page building needs a Gemini key. Add a real GEMINI_API_KEY to app/.env.local and restart the server.",
    );
  }
  return k;
}

/** Pull the first JSON object out of a response that may be fenced or prefaced. */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) throw new Error("no-json");
  return JSON.parse(body.slice(start, end + 1));
}

/** Strings are clamped and stripped of anything tag-like. Stored content is
 *  rendered as TEXT, never as HTML, so this is belt-and-braces rather than the
 *  only defence - but it keeps stray markup out of the data in the first place. */
function str(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.replace(/<[^>]*>/g, "").trim().slice(0, max);
}

/** Only same-origin paths and https links survive. Blocks javascript: URLs. */
function href(v: unknown, fallback = "/contact"): string {
  const s = str(v, 300);
  if (s.startsWith("/")) return s;
  if (/^https:\/\//i.test(s)) return s;
  return fallback;
}

const ICON_NAMES = new Set(["radio", "shield", "wrench", "signal"]);

function toCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const title = str(r.title, 80);
  if (!title) return null;
  const icon = str(r.icon, 20);
  return {
    id: newId("c"),
    title,
    body: str(r.body, 400),
    ...(ICON_NAMES.has(icon) ? { icon } : {}),
  };
}

/** Coerce one model-produced object into a valid Block, or drop it. */
function toBlock(raw: unknown): Block | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = newId();
  switch (str(r.type, 20)) {
    case "hero": {
      const title = str(r.title, 120);
      if (!title) return null;
      return {
        id,
        type: "hero",
        eyebrow: str(r.eyebrow, 60),
        title,
        body: str(r.body, 500),
        primaryLabel: str(r.primaryLabel, 40),
        primaryHref: r.primaryLabel ? href(r.primaryHref, "/products") : "",
        secondaryLabel: str(r.secondaryLabel, 40),
        secondaryHref: r.secondaryLabel ? href(r.secondaryHref) : "",
      };
    }
    case "heading": {
      const title = str(r.title, 120);
      if (!title) return null;
      return { id, type: "heading", eyebrow: str(r.eyebrow, 60), title, body: str(r.body, 500) };
    }
    case "richText": {
      const body = str(r.body, 4000);
      if (!body) return null;
      return { id, type: "richText", body };
    }
    case "cardGrid": {
      const cards = Array.isArray(r.cards)
        ? r.cards.map(toCard).filter((c): c is Card => c !== null).slice(0, 8)
        : [];
      if (!cards.length) return null;
      const cols = Number(r.columns);
      return {
        id,
        type: "cardGrid",
        columns: cols === 2 || cols === 4 ? cols : 3,
        cards,
      };
    }
    case "statStrip": {
      const stats = Array.isArray(r.stats)
        ? r.stats
            .map((s) => {
              const o = (s ?? {}) as Record<string, unknown>;
              const value = str(o.value, 20);
              return value ? { id: newId("s"), value, label: str(o.label, 60) } : null;
            })
            .filter((s): s is { id: string; value: string; label: string } => s !== null)
            .slice(0, 8)
        : [];
      if (!stats.length) return null;
      return { id, type: "statStrip", stats };
    }
    case "cta": {
      const title = str(r.title, 120);
      const label = str(r.label, 40);
      if (!title || !label) return null;
      return { id, type: "cta", title, body: str(r.body, 300), label, href: href(r.href) };
    }
    case "productGrid":
      return { id, type: "productGrid", category: str(r.category, 60) || undefined };
    case "spacer": {
      const size = str(r.size, 4);
      return { id, type: "spacer", size: size === "sm" || size === "lg" ? size : "md" };
    }
    case "heroFilm":
      return { id, type: "heroFilm" };
    case "channels":
      return { id, type: "channels" };
    case "trustBand":
      return { id, type: "trustBand" };
    default:
      // Unknown type: the model invented something. Drop it silently rather
      // than failing the whole build - the rest of the page is still useful.
      return null;
  }
}

const SYSTEM = `You lay out pages for VKT Services, a two-way-radio and communications company in Secunderabad, India, established 2008. They supply Hytera, Motorola Solutions and Kenwood radios (DMR, TETRA, PoC), body-worn cameras, CCTV and related security equipment, and they install and maintain these systems.

You do NOT write HTML, CSS or styling of any kind. You choose which of a fixed set of section blocks to use, in what order, with what words. The site renders them.

Available block types and their fields:
- hero        { type, eyebrow, title, body, primaryLabel, primaryHref, secondaryLabel, secondaryHref }
- heading     { type, eyebrow, title, body }
- richText    { type, body }                       body: plain text, blank line = new paragraph
- cardGrid    { type, columns (2|3|4), cards: [{ title, body, icon }] }   icon: radio|shield|wrench|signal
- statStrip   { type, stats: [{ value, label }] }
- cta         { type, title, body, label, href }
- productGrid { type, category }                   renders a link into the product catalog
- spacer      { type, size (sm|md|lg) }

Rules:
- Start with exactly one hero block.
- 4 to 7 blocks total. Vary them; do not use the same type three times in a row.
- Links must be internal paths. Valid ones: /products /solutions /support /about /contact
- Real, factual, plain copy. No marketing fluff, no invented statistics, no invented product names.
- These company facts are fixed and may be used: 18+ years, 500+ clients, 1000+ projects, 50+ certified professionals.
- No emoji. No em-dashes.
- Return ONLY a JSON object, no prose, no markdown fences:
{"title":"","description":"","blocks":[]}`;

export async function buildPageFromBrief(brief: string): Promise<Omit<Page, "slug">> {
  const key = geminiKey();
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${SYSTEM}\n\nBrief: ${brief}` }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 4096 },
      }),
    },
  );

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gemini request failed (${res.status}). ${detail.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!text) throw new Error("Gemini returned an empty page. Try again.");

  let parsed: Record<string, unknown>;
  try {
    parsed = extractJson(text) as Record<string, unknown>;
  } catch {
    throw new Error("Could not read the AI page. Try rephrasing the brief.");
  }

  const blocks = Array.isArray(parsed.blocks)
    ? parsed.blocks.map(toBlock).filter((b): b is Block => b !== null).slice(0, 12)
    : [];
  if (!blocks.length) throw new Error("The AI did not return any usable sections. Try again.");

  return {
    title: str(parsed.title, 120) || "New page",
    description: str(parsed.description, 300),
    blocks,
    // Always a draft. A generated page is a starting point to review, never
    // something that goes live because someone typed a sentence.
    published: false,
  };
}
