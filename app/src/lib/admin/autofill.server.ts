/* Server-only AI auto-fill for the admin panel.
 *
 *  - draftProductText(): Gemini (grounded with Google Search) drafts an honest
 *    description / tagline / classification / specs / FAQ from public info. The
 *    admin REVIEWS and edits the draft in the form before saving — nothing is
 *    written to the catalog automatically.
 *  - searchProductImages(): Google Programmable Search (Custom Search JSON API)
 *    returns REAL product photos from the web to choose from — never generated.
 *  - saveRemoteImage(): downloads the chosen photo into public/uploads so the
 *    site serves it locally instead of hotlinking someone else's server.
 *
 *  Every key is read only here (server side) and never reaches the browser.
 *  Missing keys raise a clear, actionable error the admin UI surfaces verbatim.
 */
import path from "node:path";
import process from "node:process";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

function geminiKey(): string {
  const k = process.env.GEMINI_API_KEY;
  if (!k || k.length < 20 || k === "PLACEHOLDER_API_KEY") {
    throw new Error(
      "Text auto-fill needs a Gemini key. Add a real GEMINI_API_KEY to app/.env.local and restart the server.",
    );
  }
  return k;
}

export type SpecGroupDraft = { group: string; items: { label: string; value: string }[] };
export type ProductDraft = {
  description: string;
  tagline?: string;
  classification?: string;
  specs: SpecGroupDraft[];
  faqs?: { q: string; a: string }[];
};

/** Pull the first {...} JSON object out of a model response (it may wrap it in
 *  prose or ```json fences even when asked not to). */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) throw new Error("no-json");
  return JSON.parse(body.slice(start, end + 1));
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Coerce the model's parsed object into a safe ProductDraft (types + limits
 *  aligned with the admin store schema so the result always saves cleanly). */
function normalizeDraft(raw: unknown): ProductDraft {
  const o = (raw ?? {}) as Record<string, unknown>;
  const specs: SpecGroupDraft[] = Array.isArray(o.specs)
    ? (o.specs as unknown[])
        .slice(0, 24)
        .map((g) => {
          const gg = (g ?? {}) as Record<string, unknown>;
          const items = Array.isArray(gg.items)
            ? (gg.items as unknown[])
                .slice(0, 64)
                .map((it) => {
                  const ii = (it ?? {}) as Record<string, unknown>;
                  return { label: str(ii.label, 200), value: str(ii.value, 500) };
                })
                .filter((it) => it.label && it.value)
            : [];
          return { group: str(gg.group, 200), items };
        })
        .filter((g) => g.group && g.items.length > 0)
    : [];
  const faqs = Array.isArray(o.faqs)
    ? (o.faqs as unknown[])
        .slice(0, 8)
        .map((f) => {
          const ff = (f ?? {}) as Record<string, unknown>;
          return { q: str(ff.q, 300), a: str(ff.a, 1000) };
        })
        .filter((f) => f.q && f.a)
    : [];
  return {
    description: str(o.description, 4000),
    tagline: str(o.tagline, 300) || undefined,
    classification: str(o.classification, 300) || undefined,
    specs,
    faqs: faqs.length ? faqs : undefined,
  };
}

export async function draftProductText(input: {
  name: string;
  brand?: string;
  category?: string;
  subcategory?: string;
}): Promise<ProductDraft> {
  const key = geminiKey();
  const { name, brand, category, subcategory } = input;

  const prompt = `You are a product researcher for VKT Services, a professional two-way-radio and security equipment supplier. Research the real product below using web search, then produce an accurate, honest datasheet draft.

PRODUCT
- Name: ${name}
- Brand: ${brand || "(unknown)"}
- Category: ${category || "(unknown)"}
- Subcategory: ${subcategory || "(unknown)"}

RULES
- Use only real, verifiable facts from the manufacturer or reputable sources. Never invent numbers. If a value is unknown, omit that row rather than guessing.
- description: factual, 2-4 sentences, no marketing fluff.
- specs: real specifications grouped sensibly (e.g. "General", "Environmental") as label/value rows.
- faqs: 2-4 short, genuinely useful buyer questions with honest answers.
- Return ONLY a JSON object, no markdown, exactly this shape:
{"description":"","tagline":"","classification":"","specs":[{"group":"","items":[{"label":"","value":""}]}],"faqs":[{"q":"","a":""}]}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        // grounding keeps the draft tied to real, searchable specs
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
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
  if (!text) throw new Error("Gemini returned an empty draft. Try again.");

  try {
    return normalizeDraft(extractJson(text));
  } catch {
    throw new Error("Could not read the AI draft. Try again, or fill the fields manually.");
  }
}

/* ------------------------------ image search ----------------------------- */

export type ImageCandidate = {
  url: string;
  thumbnail: string;
  source: string;
  width?: number;
  height?: number;
};

export async function searchProductImages(input: {
  name: string;
  brand?: string;
}): Promise<ImageCandidate[]> {
  const key = process.env.GOOGLE_CSE_KEY;
  const cx = process.env.GOOGLE_CSE_ID;
  if (!key || !cx) {
    throw new Error(
      "Image search needs Google keys. Add GOOGLE_CSE_KEY and GOOGLE_CSE_ID to app/.env.local and restart the server.",
    );
  }

  const q = [input.brand, input.name, "product"].filter(Boolean).join(" ");
  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", key);
  url.searchParams.set("cx", cx);
  url.searchParams.set("q", q);
  url.searchParams.set("searchType", "image");
  url.searchParams.set("num", "8");
  url.searchParams.set("imgType", "photo");
  url.searchParams.set("safe", "active");

  const res = await fetch(url);
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Image search failed (${res.status}). ${detail.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    items?: {
      link?: string;
      displayLink?: string;
      image?: { thumbnailLink?: string; contextLink?: string; width?: number; height?: number };
    }[];
  };
  return (data.items ?? [])
    .filter((it) => typeof it.link === "string")
    .map((it) => ({
      url: it.link as string,
      thumbnail: it.image?.thumbnailLink || (it.link as string),
      source: it.image?.contextLink || it.displayLink || "",
      width: it.image?.width,
      height: it.image?.height,
    }));
}

/* --------------------------- save a chosen photo ------------------------- */

const EXT_BY_MIME: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function safeStem(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "image";
}

/** Download a chosen web photo into public/uploads/images and return its local
 *  URL. Kept out of the original company-asset folders, exactly like uploads. */
export async function saveRemoteImage(input: {
  imageUrl: string;
  stem?: string;
}): Promise<{ url: string }> {
  let remote: URL;
  try {
    remote = new URL(input.imageUrl);
  } catch {
    throw new Error("That image link is not a valid URL.");
  }
  if (remote.protocol !== "https:" && remote.protocol !== "http:") {
    throw new Error("Only http(s) image links can be saved.");
  }

  const res = await fetch(remote.toString(), {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; VKT-Admin/1.0)" },
  });
  if (!res.ok) throw new Error(`Could not download that image (${res.status}).`);

  const mime = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const ext = EXT_BY_MIME[mime];
  if (!ext) throw new Error("That link is not a PNG, JPEG, WebP or GIF image.");

  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.byteLength === 0 || buf.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Image must be between 1 byte and 15 MB.");
  }

  const filename = `${safeStem(input.stem || "product")}-${Date.now()}${ext}`;
  const folder = "uploads/images";
  const abs = path.resolve(process.cwd(), "public", folder, filename);
  const fs = await import("node:fs/promises");
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, buf);

  return { url: `/${folder}/${filename}` };
}

/** Whether each capability has its keys configured (drives the admin hints). */
export function autofillStatus(): { text: boolean; images: boolean } {
  const g = process.env.GEMINI_API_KEY;
  return {
    text: Boolean(g && g.length >= 20 && g !== "PLACEHOLDER_API_KEY"),
    images: Boolean(process.env.GOOGLE_CSE_KEY && process.env.GOOGLE_CSE_ID),
  };
}
