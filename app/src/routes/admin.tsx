/* VKT admin panel — password login (ADMIN_PASSWORD env var), full product
 * CRUD over the merged catalog, image/brochure upload, auto-generated flag
 * management. Everything runs client-side against /api/admin/* (cookie
 * session); the page itself carries no secrets and is noindexed. */
import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { categoriesForList, type Category, type Product, type SpecGroup } from "../data/products";

/** A product in Trash (mirrors the server's TrashItem; kept local so the
 *  client never imports the node-only store module). */
type TrashItem = {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  image: string | null;
  deletedAt: string;
  daysLeft: number;
};

/** AI auto-fill wire types (mirror app/src/lib/admin/autofill.server.ts). */
type ProductDraft = {
  description: string;
  tagline?: string;
  classification?: string;
  specs: SpecGroup[];
  faqs?: { q: string; a: string }[];
};
type ImageCandidate = {
  url: string;
  thumbnail: string;
  source: string;
  width?: number;
  height?: number;
};
type AiCaps = { text: boolean; images: boolean };

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Admin | VKT Services" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AdminPage,
});

/* ------------------------------ shared bits ------------------------------ */

const INPUT =
  "w-full rounded-xl border px-3.5 py-2.5 text-[14px] outline-none transition-shadow " +
  "placeholder:opacity-50 focus:ring-2 focus:ring-[var(--vkt-red-hot)]";
// Solid, high-contrast surface (the faint red tint was hard to read).
const inputStyle = {
  background: "var(--vkt-bg-elevated)",
  color: "var(--vkt-text)",
  borderColor: "var(--vkt-line)",
} as const;
// Native <select> dropdown options must be styled explicitly or they render as
// low-contrast light-on-light on some browsers.
const optionStyle = { background: "var(--vkt-bg-elevated)", color: "var(--vkt-text)" };

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1 block text-[12px] font-medium" style={{ color: "var(--vkt-text-muted)" }}>
      {children}
    </span>
  );
}

function Badge({ tone, children }: { tone: "red" | "neutral"; children: React.ReactNode }) {
  return (
    <span
      className="rounded-full px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap"
      style={
        tone === "red"
          ? { background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }
          : { border: "1px solid var(--vkt-line)", color: "var(--vkt-text-faint)" }
      }
    >
      {children}
    </span>
  );
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: init?.body instanceof FormData ? undefined : { "Content-Type": "application/json" },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

/* --------------------------------- login --------------------------------- */

function Login({ onAuthed, configured }: { onAuthed: () => void; configured: boolean }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/session", { method: "POST", body: JSON.stringify({ password }) });
      onAuthed();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[70svh] items-center justify-center px-6">
      <form onSubmit={submit} className="glass glass-glow w-full max-w-sm p-8">
        <p className="font-mono text-xs tracking-[0.3em]" style={{ color: "var(--vkt-eyebrow)" }}>
          RESTRICTED CHANNEL
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Admin sign-in</h1>
        {configured ? (
          <>
            <label className="mt-6 block">
              <Label>Password</Label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                className={INPUT}
                style={inputStyle}
              />
            </label>
            {error ? (
              <p className="mt-3 text-[13px] font-medium" style={{ color: "var(--vkt-eyebrow)" }}>
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy || password.length === 0}
              className="mt-6 w-full rounded-full px-6 py-3 text-[14.5px] font-semibold text-white transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
              style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
            >
              {busy ? "Checking…" : "Sign in"}
            </button>
          </>
        ) : (
          <p
            className="mt-5 text-[14px] leading-relaxed"
            style={{ color: "var(--vkt-text-muted)" }}
          >
            Admin is not configured yet. Set the <code>ADMIN_PASSWORD</code> environment variable
            (at least 8 characters) — for local use put it in <code>app/.env.local</code> — then
            restart the server.
          </p>
        )}
      </form>
    </div>
  );
}

/* ------------------------------ spec editor ------------------------------ */

function SpecsEditor({
  specs,
  onChange,
}: {
  specs: SpecGroup[];
  onChange: (next: SpecGroup[]) => void;
}) {
  const update = (i: number, group: SpecGroup) =>
    onChange(specs.map((g, gi) => (gi === i ? group : g)));

  return (
    <div className="space-y-4">
      {specs.map((g, gi) => (
        <div key={gi} className="rounded-2xl border p-3" style={{ borderColor: "var(--vkt-line)" }}>
          <div className="flex items-center gap-2">
            <input
              value={g.group}
              onChange={(e) => update(gi, { ...g, group: e.target.value })}
              placeholder="Group name (e.g. General)"
              className={INPUT}
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => onChange(specs.filter((_, i) => i !== gi))}
              className="shrink-0 rounded-full px-3 py-2 text-[12px] font-semibold"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              Remove
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {g.items.map((it, ii) => (
              <div key={ii} className="flex items-center gap-2">
                <input
                  value={it.label}
                  onChange={(e) =>
                    update(gi, {
                      ...g,
                      items: g.items.map((x, i) =>
                        i === ii ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Label"
                  className={INPUT}
                  style={inputStyle}
                />
                <input
                  value={it.value}
                  onChange={(e) =>
                    update(gi, {
                      ...g,
                      items: g.items.map((x, i) =>
                        i === ii ? { ...x, value: e.target.value } : x,
                      ),
                    })
                  }
                  placeholder="Value"
                  className={INPUT}
                  style={inputStyle}
                />
                <button
                  type="button"
                  aria-label="Remove row"
                  onClick={() => update(gi, { ...g, items: g.items.filter((_, i) => i !== ii) })}
                  className="shrink-0 rounded-full p-2"
                  style={{ color: "var(--vkt-text-faint)" }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="h-4 w-4"
                  >
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => update(gi, { ...g, items: [...g.items, { label: "", value: "" }] })}
              className="rounded-full px-3 py-1.5 text-[12px] font-semibold"
              style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }}
            >
              + Add row
            </button>
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...specs, { group: "", items: [{ label: "", value: "" }] }])}
        className="glass rounded-full px-4 py-2 text-[12.5px] font-semibold"
        style={{ borderRadius: 999 }}
      >
        + Add spec group
      </button>
    </div>
  );
}

/* ------------------------------ product form ----------------------------- */

const EMPTY: Product = {
  id: "",
  name: "",
  brand: "",
  category: "DMR",
  subcategory: "",
  image: null,
  description: "",
  specs: [],
  brochureUrl: null,
  isAutoGenerated: false,
};

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function ProductForm({
  initial,
  isNew,
  categories,
  onSaved,
  onClose,
}: {
  initial: Product;
  isNew: boolean;
  categories: string[];
  onSaved: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Product>(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<"image" | "brochure" | null>(null);
  const [ai, setAi] = useState<"text" | "images" | "save" | null>(null);
  const [aiCaps, setAiCaps] = useState<AiCaps>({ text: true, images: true });
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<ImageCandidate[] | null>(null);

  const set = <K extends keyof Product>(key: K, value: Product[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  // Learn which auto-fill capabilities have their keys set (drives the hints).
  useEffect(() => {
    let cancelled = false;
    api<AiCaps>("/api/admin/autofill")
      .then((c) => !cancelled && setAiCaps(c))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function autofillText() {
    if (!draft.name.trim()) {
      setError("Enter a product name first, then auto-fill.");
      return;
    }
    setAi("text");
    setError(null);
    setAiNote(null);
    try {
      const { draft: d } = await api<{ draft: ProductDraft }>("/api/admin/autofill", {
        method: "POST",
        body: JSON.stringify({
          mode: "text",
          name: draft.name,
          brand: draft.brand,
          category: draft.category,
          subcategory: draft.subcategory,
        }),
      });
      setDraft((cur) => ({
        ...cur,
        description: d.description || cur.description,
        tagline: d.tagline ?? cur.tagline,
        classification: d.classification ?? cur.classification,
        specs: d.specs.length ? d.specs : cur.specs,
        isAutoGenerated: true,
      }));
      setAiNote(
        "AI draft applied and flagged auto-generated. Review every field — especially the specs — and correct anything before saving.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auto-fill failed");
    } finally {
      setAi(null);
    }
  }

  async function findImages() {
    if (!draft.name.trim()) {
      setError("Enter a product name first, then search for photos.");
      return;
    }
    setAi("images");
    setError(null);
    setCandidates(null);
    try {
      const { images } = await api<{ images: ImageCandidate[] }>("/api/admin/autofill", {
        method: "POST",
        body: JSON.stringify({ mode: "images", name: draft.name, brand: draft.brand }),
      });
      setCandidates(images);
      if (images.length === 0) setError("No photos found. Try a more specific product name.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image search failed");
    } finally {
      setAi(null);
    }
  }

  async function pickImage(c: ImageCandidate) {
    setAi("save");
    setError(null);
    try {
      const { url } = await api<{ url: string }>("/api/admin/autofill", {
        method: "POST",
        body: JSON.stringify({ mode: "save-image", imageUrl: c.url, name: draft.name }),
      });
      setDraft((cur) => ({ ...cur, image: url, isAutoGenerated: true }));
      setCandidates(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that photo");
    } finally {
      setAi(null);
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  async function upload(kind: "image" | "brochure", file: File) {
    setUploading(kind);
    setError(null);
    try {
      const form = new FormData();
      form.set("kind", kind);
      form.set("file", file);
      const { url } = await api<{ url: string }>("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      if (kind === "image") set("image", url);
      else set("brochureUrl", url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const payload: Product = {
        ...draft,
        id: isNew ? slugify(draft.id || draft.name) : draft.id,
        specs: draft.specs
          .map((g) => ({ ...g, items: g.items.filter((i) => i.label.trim() && i.value.trim()) }))
          .filter((g) => g.group.trim() && g.items.length > 0),
      };
      await api("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="fixed inset-0 cursor-default"
        style={{
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
        }}
      />
      <form
        onSubmit={save}
        className="glass glass-strong vkt-pop relative z-10 my-4 w-full max-w-2xl p-6 sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold tracking-tight">
            {isNew ? "Add product" : `Edit: ${initial.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{ borderRadius: 999 }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="h-[18px] w-[18px]"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* AI auto-fill */}
        <div
          className="mt-5 rounded-2xl border p-3"
          style={{ borderColor: "var(--vkt-line)", background: "var(--vkt-red-soft)" }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void autofillText()}
              disabled={ai !== null}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold text-white transition-transform duration-150 active:scale-[0.97] disabled:opacity-50"
              style={{ background: "var(--vkt-red)" }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-[15px] w-[15px]"
              >
                <path d="M5 3v4M3 5h4M6 17v4M4 19h4M13 3l2.5 6.5L22 12l-6.5 2.5L13 21l-2.5-6.5L4 12l6.5-2.5L13 3z" />
              </svg>
              {ai === "text" ? "Researching…" : "Auto-fill details from web"}
            </button>
            <span className="text-[12px]" style={{ color: "var(--vkt-text-muted)" }}>
              Drafts the description, classification and specs from public info. Always review
              before saving.
            </span>
          </div>
          {!aiCaps.text ? (
            <p className="mt-2 text-[11.5px]" style={{ color: "var(--vkt-text-faint)" }}>
              Text auto-fill needs a real <code>GEMINI_API_KEY</code> in <code>app/.env.local</code>
              .
            </p>
          ) : null}
          {aiNote ? (
            <p className="mt-2 text-[12px] font-medium" style={{ color: "var(--vkt-eyebrow)" }}>
              {aiNote}
            </p>
          ) : null}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <Label>Name</Label>
            <input
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
              className={INPUT}
              style={inputStyle}
              required
            />
          </label>
          <label className="block">
            <Label>Brand</Label>
            <input
              value={draft.brand}
              onChange={(e) => set("brand", e.target.value)}
              className={INPUT}
              style={inputStyle}
            />
          </label>
          <label className="block">
            <Label>Category</Label>
            <input
              value={draft.category}
              onChange={(e) => set("category", e.target.value)}
              list="vkt-category-list"
              className={INPUT}
              style={inputStyle}
              placeholder="Pick one, or type a new category"
              required
            />
            <datalist id="vkt-category-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <span className="mt-1 block text-[11px]" style={{ color: "var(--vkt-text-faint)" }}>
              Type a name that isn&apos;t listed to create a new category.
            </span>
          </label>
          <label className="block">
            <Label>Subcategory</Label>
            <input
              value={draft.subcategory}
              onChange={(e) => set("subcategory", e.target.value)}
              className={INPUT}
              style={inputStyle}
              required
            />
          </label>
          <label className="block">
            <Label>Tagline</Label>
            <input
              value={draft.tagline ?? ""}
              onChange={(e) => set("tagline", e.target.value || undefined)}
              className={INPUT}
              style={inputStyle}
            />
          </label>
          <label className="block">
            <Label>Classification</Label>
            <input
              value={draft.classification ?? ""}
              onChange={(e) => set("classification", e.target.value || undefined)}
              className={INPUT}
              style={inputStyle}
            />
          </label>
        </div>

        <label className="mt-4 block">
          <Label>Description</Label>
          <textarea
            value={draft.description}
            onChange={(e) => set("description", e.target.value)}
            rows={4}
            className={INPUT}
            style={{ ...inputStyle, resize: "vertical" }}
          />
        </label>

        {/* media */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border p-3" style={{ borderColor: "var(--vkt-line)" }}>
            <Label>Product image</Label>
            <div className="flex items-center gap-3">
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                style={{ background: "linear-gradient(155deg,#f6f6f7,#e4e4e8)" }}
              >
                {draft.image ? (
                  <img
                    src={draft.image}
                    alt=""
                    className="max-h-[85%] max-w-[85%] object-contain"
                  />
                ) : (
                  <span className="text-[10px]" style={{ color: "#9b9ba3" }}>
                    none
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <label
                  className="inline-block cursor-pointer rounded-full px-3.5 py-2 text-[12.5px] font-semibold"
                  style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }}
                >
                  {uploading === "image" ? "Uploading…" : "Upload image"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void upload("image", f);
                      e.target.value = "";
                    }}
                  />
                </label>
                {draft.image ? (
                  <button
                    type="button"
                    onClick={() => set("image", null)}
                    className="ml-2 text-[12px] font-medium"
                    style={{ color: "var(--vkt-text-faint)" }}
                  >
                    Remove
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void findImages()}
                  disabled={ai !== null}
                  className="mt-2 block text-[12px] font-semibold disabled:opacity-50"
                  style={{ color: "var(--vkt-eyebrow)" }}
                >
                  {ai === "images" ? "Searching…" : "Find photos online"}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border p-3" style={{ borderColor: "var(--vkt-line)" }}>
            <Label>Brochure (PDF)</Label>
            <div className="flex items-center gap-3">
              <label
                className="inline-block cursor-pointer rounded-full px-3.5 py-2 text-[12.5px] font-semibold"
                style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }}
              >
                {uploading === "brochure" ? "Uploading…" : "Upload PDF"}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void upload("brochure", f);
                    e.target.value = "";
                  }}
                />
              </label>
              {draft.brochureUrl ? (
                <span
                  className="flex min-w-0 items-center gap-2 text-[12px]"
                  style={{ color: "var(--vkt-text-muted)" }}
                >
                  <a
                    href={draft.brochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="truncate underline"
                  >
                    {draft.brochureUrl.split("/").pop()}
                  </a>
                  <button
                    type="button"
                    aria-label="Remove brochure"
                    onClick={() => set("brochureUrl", null)}
                    style={{ color: "var(--vkt-text-faint)" }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      className="h-3.5 w-3.5"
                    >
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              ) : (
                <span className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
                  none
                </span>
              )}
            </div>
          </div>
        </div>

        {/* online photo candidates */}
        {candidates && candidates.length > 0 ? (
          <div className="mt-4 rounded-2xl border p-3" style={{ borderColor: "var(--vkt-line)" }}>
            <div className="flex items-center justify-between">
              <Label>Pick a photo — it downloads into your site</Label>
              <button
                type="button"
                onClick={() => setCandidates(null)}
                className="text-[12px]"
                style={{ color: "var(--vkt-text-faint)" }}
              >
                Clear
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {candidates.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => void pickImage(c)}
                  disabled={ai !== null}
                  title={c.source}
                  className="aspect-square overflow-hidden rounded-xl border transition-transform duration-150 active:scale-95 disabled:opacity-50"
                  style={{ borderColor: "var(--vkt-line)", background: "#fff" }}
                >
                  <img
                    src={c.thumbnail}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px]" style={{ color: "var(--vkt-text-faint)" }}>
              {ai === "save"
                ? "Saving photo…"
                : "Real photos from the web — make sure you have the right to use the one you choose."}
            </p>
          </div>
        ) : null}

        {/* flags */}
        <label className="mt-4 flex items-center gap-3">
          <input
            type="checkbox"
            checked={draft.isAutoGenerated}
            onChange={(e) => set("isAutoGenerated", e.target.checked)}
            className="h-4 w-4 accent-[var(--vkt-red)]"
          />
          <span className="text-[13.5px]">
            Auto-generated media{" "}
            <span style={{ color: "var(--vkt-text-faint)" }}>
              (non-original — replace with company media when available)
            </span>
          </span>
        </label>

        {/* specs */}
        <div className="mt-6">
          <Label>Specifications</Label>
          <SpecsEditor specs={draft.specs} onChange={(s) => set("specs", s)} />
        </div>

        {error ? (
          <p className="mt-4 text-[13px] font-medium" style={{ color: "var(--vkt-eyebrow)" }}>
            {error}
          </p>
        ) : null}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="glass rounded-full px-5 py-2.5 text-[13.5px] font-semibold"
            style={{ borderRadius: 999 }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || uploading !== null}
            className="rounded-full px-6 py-2.5 text-[13.5px] font-semibold text-white transition-transform duration-150 active:scale-[0.97] disabled:opacity-50"
            style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
          >
            {busy ? "Saving…" : "Save product"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------- dashboard ------------------------------- */

function Dashboard({ onLogout, devNoAuth }: { onLogout: () => void; devNoAuth: boolean }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [patches, setPatches] = useState<Record<string, "edited">>({});
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  /* 140 products in one flat list is unusable — these narrow it to the handful
     you actually came to change. `coverage` is the one that earns its place:
     "which products still have no datasheet / no 3D" was previously a question
     you could only answer by scrolling. */
  const [subcategory, setSubcategory] = useState<string>("All");
  const [coverage, setCoverage] = useState<"all" | "noBrochure" | "no3d" | "auto">("all");
  const [sort, setSort] = useState<"name" | "brand" | "category">("name");
  const [grouped, setGrouped] = useState(true);
  const [tab, setTab] = useState<"products" | "trash" | "coverage">("products");
  const [editing, setEditing] = useState<{ product: Product; isNew: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trash, setTrash] = useState<TrashItem[]>([]);

  const loadTrash = useCallback(async () => {
    try {
      const data = await api<{ items: TrashItem[] }>("/api/admin/trash");
      setTrash(data.items);
    } catch {
      /* leave trash as-is; the main error banner covers hard failures */
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const data = await api<{ products: Product[]; patches: Record<string, "edited"> }>(
        "/api/admin/products",
      );
      setProducts(data.products);
      setPatches(data.patches);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load products");
    }
  }, []);

  useEffect(() => {
    void load();
    void loadTrash();
  }, [load, loadTrash]);

  // Known categories first, then any admin-created ones present in the data.
  const categories = useMemo(() => categoriesForList(products ?? []), [products]);

  /* Subcategories of the chosen category only — offering all 25 at once when
     you have already picked "DMR" is noise. */
  const subcategories = useMemo(() => {
    if (!products) return [];
    const pool = category === "All" ? products : products.filter((p) => p.category === category);
    return [...new Set(pool.map((p) => p.subcategory).filter(Boolean))].sort();
  }, [products, category]);

  const visible = useMemo(() => {
    if (!products) return [];
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    const out = products.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (subcategory !== "All" && p.subcategory !== subcategory) return false;
      if (coverage === "noBrochure" && p.brochureUrl) return false;
      if (coverage === "no3d" && p.model3d) return false;
      if (coverage === "auto" && !p.isAutoGenerated) return false;
      if (tokens.length === 0) return true;
      const hay = `${p.name} ${p.brand} ${p.category} ${p.subcategory} ${p.id}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
    const by = (a: Product, b: Product) =>
      sort === "brand"
        ? (a.brand || "~").localeCompare(b.brand || "~") || a.name.localeCompare(b.name)
        : sort === "category"
          ? `${a.category}${a.subcategory}`.localeCompare(`${b.category}${b.subcategory}`) ||
            a.name.localeCompare(b.name)
          : a.name.localeCompare(b.name);
    const groupKey = (p: Product) => `${p.category} · ${p.subcategory || "Other"}`;
    return [...out].sort((a, b) =>
      grouped ? groupKey(a).localeCompare(groupKey(b)) || by(a, b) : by(a, b),
    );
  }, [products, query, category, subcategory, coverage, sort, grouped]);

  /* Grouped view: one collapsible section per category · subcategory, so a
     140-row wall becomes ~25 headed groups you can scan. */
  const groups = useMemo(() => {
    const m = new Map<string, Product[]>();
    for (const p of visible) {
      const k = `${p.category} · ${p.subcategory || "Other"}`;
      const arr = m.get(k);
      if (arr) arr.push(p);
      else m.set(k, [p]);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [visible]);

  /* Coverage tab numbers, computed once from the live merged catalog rather
     than hardcoded, so they cannot drift from reality. */
  const stats = useMemo(() => {
    const all = products ?? [];
    const HANDHELD = new Set([
      "Handsets",
      "Handset Terminals",
      "PoC Radios",
      "Hytera",
      "Aspera",
      "Skyfone",
      "Access",
      "AirMob",
      "Kenwee",
      "Kenwood",
      "I-Comm",
    ]);
    const hand = all.filter((p) => HANDHELD.has(p.subcategory));
    return {
      total: all.length,
      brochure: all.filter((p) => p.brochureUrl).length,
      model3d: all.filter((p) => p.model3d).length,
      auto: all.filter((p) => p.isAutoGenerated).length,
      handheld: hand.length,
      handheld3d: hand.filter((p) => p.model3d).length,
    };
  }, [products]);

  async function remove(p: Product) {
    if (!window.confirm(`Move "${p.name}" to Trash? You can restore it within 30 days.`)) return;
    try {
      await api(`/api/admin/products/${encodeURIComponent(p.id)}`, { method: "DELETE" });
      await Promise.all([load(), loadTrash()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function restore(item: TrashItem) {
    try {
      await api(`/api/admin/products/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ restore: true }),
      });
      await Promise.all([load(), loadTrash()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Restore failed");
    }
  }

  async function purge(item: TrashItem) {
    if (!window.confirm(`Permanently delete "${item.name}"? This cannot be undone.`)) return;
    try {
      await api(`/api/admin/products/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ purge: true }),
      });
      await loadTrash();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function reset(p: Product) {
    if (!window.confirm(`Discard admin edits to "${p.name}" and restore the original entry?`))
      return;
    try {
      await api(`/api/admin/products/${encodeURIComponent(p.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ reset: true }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    }
  }

  async function logout() {
    await api("/api/admin/session", { method: "DELETE" }).catch(() => undefined);
    onLogout();
  }

  const autoCount = products?.filter((p) => p.isAutoGenerated).length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-28 pb-24 sm:px-6">
      {devNoAuth ? (
        <div
          className="mb-6 flex items-center gap-3 rounded-2xl p-4"
          style={{ background: "var(--vkt-red-soft)", border: "1px solid var(--vkt-red)" }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5 shrink-0"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            <path d="M12 9v4M12 17h.01M10.3 3.9l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0z" />
          </svg>
          <p className="text-[13px] leading-snug" style={{ color: "var(--vkt-text)" }}>
            <span className="font-semibold">Login is disabled for testing.</span> Anyone who reaches
            this page can edit products. Set <code>ADMIN_DEV_NO_AUTH=false</code> in{" "}
            <code>app/.env.local</code> to re-enable the password. (This bypass only works in local
            dev — never in a deployed build.)
          </p>
        </div>
      ) : null}

      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-[0.3em]" style={{ color: "var(--vkt-eyebrow)" }}>
            CONTROL ROOM
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Product admin</h1>
          {products ? (
            <p className="mt-2 text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              {products.length} products · {autoCount} flagged auto-generated
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setEditing({ product: EMPTY, isNew: true })}
            className="rounded-full px-5 py-2.5 text-[13.5px] font-semibold text-white transition-transform duration-150 active:scale-95"
            style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
          >
            + Add product
          </button>
          {!devNoAuth ? (
            <button
              type="button"
              onClick={logout}
              className="glass rounded-full px-5 py-2.5 text-[13.5px] font-semibold"
              style={{ borderRadius: 999 }}
            >
              Sign out
            </button>
          ) : null}
        </div>
      </div>

      {/* tabs — Trash and Coverage used to be a toggle and a thing you counted
          by hand; each is now its own view so the Products tab stays a list of
          products and nothing else. Scrolls horizontally on narrow screens
          rather than wrapping into a second row. */}
      <div className="mt-6 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="glass inline-flex gap-1 rounded-full p-1">
          {(
            [
              ["products", `Products${products ? ` (${products.length})` : ""}`],
              ["trash", `Trash${trash.length ? ` (${trash.length})` : ""}`],
              ["coverage", "Coverage"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                if (id === "trash") void loadTrash();
              }}
              className="shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors"
              style={
                tab === id
                  ? { background: "var(--vkt-red)", color: "#fff" }
                  : { color: "var(--vkt-text-muted)" }
              }
              aria-pressed={tab === id}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* toolbar — only meaningful on the Products tab */}
      {tab === "products" ? (
        <div className="glass mt-4 flex flex-col gap-3 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, brand, id…"
              className={INPUT + " sm:flex-1"}
              style={inputStyle}
              aria-label="Search products"
            />
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as Category | "All");
                setSubcategory("All");
              }}
              className={INPUT + " sm:w-52"}
              style={inputStyle}
              aria-label="Filter by category"
            >
              <option value="All" style={optionStyle}>
                All categories
              </option>
              {categories.map((c) => (
                <option key={c} value={c} style={optionStyle}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className={INPUT + " sm:w-52"}
              style={inputStyle}
              aria-label="Filter by subcategory"
            >
              <option value="All" style={optionStyle}>
                All subcategories
              </option>
              {subcategories.map((c) => (
                <option key={c} value={c} style={optionStyle}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <select
              value={coverage}
              onChange={(e) => setCoverage(e.target.value as typeof coverage)}
              className={INPUT + " sm:w-64"}
              style={inputStyle}
              aria-label="Filter by what is missing"
            >
              <option value="all" style={optionStyle}>
                Everything
              </option>
              <option value="noBrochure" style={optionStyle}>
                Missing a brochure
              </option>
              <option value="no3d" style={optionStyle}>
                Missing a 3D model
              </option>
              <option value="auto" style={optionStyle}>
                AI-compiled sheet
              </option>
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className={INPUT + " sm:w-44"}
              style={inputStyle}
              aria-label="Sort"
            >
              <option value="name" style={optionStyle}>
                Sort by name
              </option>
              <option value="brand" style={optionStyle}>
                Sort by brand
              </option>
              <option value="category" style={optionStyle}>
                Sort by category
              </option>
            </select>
            <button
              type="button"
              onClick={() => setGrouped((v) => !v)}
              className="glass shrink-0 rounded-full px-4 py-2.5 text-[13px] font-semibold"
              style={{ borderRadius: 999 }}
              aria-pressed={grouped}
            >
              {grouped ? "Grouped" : "Flat list"}
            </button>
            <p className="text-[12.5px] sm:ml-auto" style={{ color: "var(--vkt-text-faint)" }}>
              {visible.length} shown
              {visible.length !== (products?.length ?? 0) ? ` of ${products?.length ?? 0}` : ""}
            </p>
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="mt-4 text-[13.5px] font-medium" style={{ color: "var(--vkt-eyebrow)" }}>
          {error}
        </p>
      ) : null}

      {/* trash */}
      {tab === "trash" ? (
        <div className="glass mt-6 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[15px] font-semibold">Trash</h2>
            <p className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
              Deleted products are kept for 30 days, then permanently removed.
            </p>
          </div>
          {trash.length === 0 ? (
            <p className="mt-4 text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              Trash is empty.
            </p>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              {trash.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl p-2.5"
                  style={{ border: "1px solid var(--vkt-line)" }}
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg"
                    style={{ background: "linear-gradient(155deg,#f6f6f7,#e4e4e8)" }}
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt=""
                        loading="lazy"
                        className="max-h-[82%] max-w-[82%] object-contain"
                      />
                    ) : (
                      <span className="text-[8px]" style={{ color: "#9b9ba3" }}>
                        no image
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">{item.name}</p>
                    <p
                      className="mt-0.5 truncate text-[12px]"
                      style={{ color: "var(--vkt-text-faint)" }}
                    >
                      {[item.category, item.subcategory].filter(Boolean).join(" · ")} ·{" "}
                      {item.daysLeft} day{item.daysLeft === 1 ? "" : "s"} left
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void restore(item)}
                      className="rounded-full px-3.5 py-2 text-[12.5px] font-semibold"
                      style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }}
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() => void purge(item)}
                      className="rounded-full px-3 py-2 text-[12.5px] font-medium"
                      style={{ color: "var(--vkt-text-muted)" }}
                    >
                      Delete forever
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* coverage — the numbers the user kept asking for, computed live from the
          merged catalog so they can never drift from what is actually shipped */}
      {tab === "coverage" && products ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["Brochures", stats.brochure, stats.total, "products with a datasheet"],
              ["3D models", stats.model3d, stats.total, "products with a 3D preview"],
              ["Walkie-talkies with 3D", stats.handheld3d, stats.handheld, "handhelds only"],
              ["AI-compiled sheets", stats.auto, stats.total, "flagged, not real datasheets"],
            ] as const
          ).map(([label, have, of, note]) => (
            <div key={label} className="glass p-5">
              <p
                className="font-mono text-[10.5px] tracking-[0.24em]"
                style={{ color: "var(--vkt-eyebrow)" }}
              >
                {label.toUpperCase()}
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums">
                {have}
                <span
                  className="text-[16px] font-medium"
                  style={{ color: "var(--vkt-text-faint)" }}
                >
                  {" / "}
                  {of}
                </span>
              </p>
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full"
                style={{ background: "var(--vkt-line)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${of ? (have / of) * 100 : 0}%`, background: "var(--vkt-red)" }}
                />
              </div>
              <p className="mt-2 text-[12.5px]" style={{ color: "var(--vkt-text-muted)" }}>
                {note}
              </p>
            </div>
          ))}
          <div className="glass p-5 sm:col-span-2 lg:col-span-3">
            <p className="text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              Use the Products tab&rsquo;s &ldquo;Missing a brochure&rdquo; or &ldquo;Missing a 3D
              model&rdquo; filter to work through the gaps. Generic component types (antennas,
              filters, accessories) have no manufacturer datasheet to find, so they are expected to
              stay empty.
            </p>
          </div>
        </div>
      ) : null}

      {/* list */}
      {tab !== "products" ? null : !products ? (
        <div className="mt-10 flex flex-col gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="shimmer h-16 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {visible.map((p, i) => {
            const gk = `${p.category} · ${p.subcategory || "Other"}`;
            const prev =
              i > 0
                ? `${visible[i - 1].category} · ${visible[i - 1].subcategory || "Other"}`
                : null;
            const head = grouped && gk !== prev;
            const count = grouped
              ? visible.filter((x) => `${x.category} · ${x.subcategory || "Other"}` === gk).length
              : 0;
            return (
              <Fragment key={p.id}>
                {head ? (
                  <p
                    className="mt-4 px-1 font-mono text-[10.5px] tracking-[0.24em] first:mt-0"
                    style={{ color: "var(--vkt-eyebrow)" }}
                  >
                    {gk.toUpperCase()} · {count}
                  </p>
                ) : null}
                <div className="glass flex items-center gap-3 p-2.5 sm:gap-4 sm:p-3">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl sm:h-16 sm:w-16"
                    style={{ background: "linear-gradient(155deg,#f6f6f7,#e4e4e8)" }}
                  >
                    {p.image ? (
                      <img
                        src={p.image}
                        alt=""
                        loading="lazy"
                        className="max-h-[82%] max-w-[82%] object-contain"
                      />
                    ) : (
                      <span className="text-[9px]" style={{ color: "#9b9ba3" }}>
                        no image
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[14.5px] font-semibold">{p.name}</p>
                      {p.isAutoGenerated ? <Badge tone="red">AUTO-GENERATED</Badge> : null}
                      {patches[p.id] === "edited" ? <Badge tone="neutral">EDITED</Badge> : null}
                    </div>
                    <p
                      className="mt-0.5 truncate text-[12px]"
                      style={{ color: "var(--vkt-text-faint)" }}
                    >
                      {[p.brand, p.category, p.subcategory].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditing({ product: p, isNew: false })}
                      className="rounded-full px-3.5 py-2 text-[12.5px] font-semibold"
                      style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }}
                    >
                      Edit
                    </button>
                    {patches[p.id] === "edited" ? (
                      <button
                        type="button"
                        onClick={() => void reset(p)}
                        className="hidden rounded-full px-3 py-2 text-[12.5px] font-medium sm:block"
                        style={{ color: "var(--vkt-text-muted)" }}
                      >
                        Reset
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void remove(p)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-full p-2"
                      style={{ color: "var(--vkt-text-faint)" }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-[17px] w-[17px]"
                      >
                        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              </Fragment>
            );
          })}
          {visible.length === 0 ? (
            <p className="mt-8 text-center text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
              No products match.
            </p>
          ) : null}
        </div>
      )}

      {editing ? (
        <ProductForm
          initial={editing.product}
          isNew={editing.isNew}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void load();
          }}
        />
      ) : null}
    </div>
  );
}

/* --------------------------------- page ---------------------------------- */

function AdminPage() {
  const [state, setState] = useState<"loading" | "login" | "authed">("loading");
  const [configured, setConfigured] = useState(true);
  const [devNoAuth, setDevNoAuth] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void api<{ configured: boolean; authed: boolean; devNoAuth?: boolean }>("/api/admin/session")
      .then((s) => {
        if (cancelled) return;
        setConfigured(s.configured);
        setDevNoAuth(Boolean(s.devNoAuth));
        setState(s.authed ? "authed" : "login");
      })
      .catch(() => {
        if (!cancelled) setState("login");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-[100svh] overflow-x-clip">
      {state === "loading" ? (
        <div className="flex min-h-[70svh] items-center justify-center">
          <p
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-text-faint)" }}
          >
            TUNING…
          </p>
        </div>
      ) : state === "login" ? (
        <Login configured={configured} onAuthed={() => setState("authed")} />
      ) : (
        <Dashboard onLogout={() => setState("login")} devNoAuth={devNoAuth} />
      )}
    </div>
  );
}
