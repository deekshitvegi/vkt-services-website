/* /fullyeditmode — the structural site editor.
 *
 * Separate from /admin on purpose. /admin edits the product catalog; this edits
 * the SITE: which tabs the header has, what pages exist, and what blocks each
 * page is made of. Different power, different password (EDITOR_PASSWORD), own
 * cookie — see lib/site/auth.server.ts.
 *
 * Everything here writes DATA. The editor cannot emit markup, CSS or colour;
 * it chooses block types and fills in their fields, and block-renderer.tsx
 * decides how those are drawn. That is what keeps browser-built pages inside
 * the design language instead of drifting into off-brand one-offs.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { PageShell } from "../components/vkt/page-shell";
import { ContentEditor } from "../components/vkt/content-editor";
import { HeroBlockFields } from "../components/vkt/hero-block-fields";
import { BlocksView } from "../components/vkt/block-renderer";
import { newId, slugify, type Block, type NavItem, type Page } from "../lib/site/schema";
import { invalidateNav } from "../lib/site/use-nav";

export const Route = createFileRoute("/fullyeditmode")({
  head: () => ({
    meta: [
      { title: "Site editor — VKT Services" },
      // Never index the editor.
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: FullyEditMode,
});

/* ------------------------------ primitives ------------------------------- */

const INPUT =
  "glass-chip w-full rounded-xl px-3 py-2 text-[14px] outline-none focus:ring-2 focus:ring-[var(--vkt-red)]";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span
        className="mb-1.5 block font-mono text-[10.5px] tracking-[0.22em]"
        style={{ color: "var(--vkt-eyebrow)" }}
      >
        {label.toUpperCase()}
      </span>
      {children}
    </label>
  );
}

function Btn({
  children,
  onClick,
  tone = "ghost",
  type = "button",
  disabled,
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  tone?: "primary" | "ghost" | "danger";
  type?: "button" | "submit";
  disabled?: boolean;
  title?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-transform duration-150 active:scale-95 disabled:opacity-40";
  if (tone === "primary") {
    return (
      <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={`${base} text-white no-halo`}
        style={{ background: "var(--vkt-red)" }}
      >
        {children}
      </button>
    );
  }
  if (tone === "danger") {
    return (
      <button
        type={type}
        onClick={onClick}
        disabled={disabled}
        title={title}
        className={`${base} glass`}
        style={{ color: "var(--vkt-red)" }}
      >
        {children}
      </button>
    );
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${base} glass`}
    >
      {children}
    </button>
  );
}

/* --------------------------------- login --------------------------------- */

function Login({ onAuthed, configured }: { onAuthed: () => void; configured: boolean }) {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/site/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!r.ok) {
        const b = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(b.error ?? "Wrong password");
      }
      onAuthed();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto flex min-h-[70svh] max-w-md items-center px-6">
      <form onSubmit={submit} className="glass w-full p-8">
        <p
          className="font-mono text-[10.5px] tracking-[0.28em]"
          style={{ color: "var(--vkt-eyebrow)" }}
        >
          SITE EDITOR
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Full edit mode</h1>
        <p className="mt-2 text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
          Edit the header, pages and page content. This is a separate login from the product admin.
        </p>
        {!configured ? (
          <p className="mt-5 text-[13px]" style={{ color: "var(--vkt-red)" }}>
            EDITOR_PASSWORD is not set in app/.env.local, so the editor cannot be opened yet.
          </p>
        ) : (
          <>
            <div className="mt-6">
              <Field label="Password">
                <input
                  className={INPUT}
                  type="password"
                  value={password}
                  autoFocus
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </div>
            {err ? (
              <p className="mt-3 text-[13px]" style={{ color: "var(--vkt-red)" }}>
                {err}
              </p>
            ) : null}
            <div className="mt-5">
              <Btn type="submit" tone="primary" disabled={busy}>
                {busy ? "Checking…" : "Enter"}
              </Btn>
            </div>
          </>
        )}
      </form>
    </section>
  );
}

/* ------------------------------ navigation ------------------------------- */

function NavEditor() {
  const [nav, setNav] = useState<NavItem[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/site/nav")
      .then((r) => r.json())
      .then((d: { nav: NavItem[] }) => setNav(d.nav))
      .catch(() => setNav([]));
  }, []);

  const patch = (id: string, next: Partial<NavItem>) =>
    setNav((cur) => cur?.map((n) => (n.id === id ? { ...n, ...next } : n)) ?? cur);

  const move = (i: number, delta: number) =>
    setNav((cur) => {
      if (!cur) return cur;
      const j = i + delta;
      if (j < 0 || j >= cur.length) return cur;
      const copy = [...cur];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  const save = async () => {
    if (!nav) return;
    setSaving(true);
    setMsg(null);
    try {
      const r = await fetch("/api/site/nav", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nav }),
      });
      if (!r.ok) throw new Error("Save failed");
      // The header caches the nav in a module-level variable so every page does
      // not refetch it; clear that or the change would not appear until reload.
      invalidateNav();
      setMsg("Saved. The header updates on your next navigation.");
    } catch {
      setMsg("Could not save.");
    } finally {
      setSaving(false);
    }
  };

  if (!nav)
    return (
      <p className="text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
        Loading…
      </p>
    );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Header tabs</h2>
          <p className="mt-1 text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
            Add, rename, reorder or hide the links in the top nav and the phone tab bar.
          </p>
        </div>
        <div className="flex gap-2">
          <Btn onClick={() => setNav([...nav, { id: newId("nav"), label: "New tab", href: "/" }])}>
            Add tab
          </Btn>
          <Btn tone="primary" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save header"}
          </Btn>
        </div>
      </div>

      {msg ? (
        <p className="mt-3 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
          {msg}
        </p>
      ) : null}

      <div className="mt-5 space-y-3">
        {nav.map((n, i) => (
          <div key={n.id} className="glass flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field label="Label">
                <input
                  className={INPUT}
                  value={n.label}
                  onChange={(e) => patch(n.id, { label: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex-1">
              <Field label="Links to">
                <input
                  className={INPUT}
                  value={n.href}
                  onChange={(e) => patch(n.id, { href: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Btn onClick={() => move(i, -1)} disabled={i === 0} title="Move up">
                ↑
              </Btn>
              <Btn onClick={() => move(i, 1)} disabled={i === nav.length - 1} title="Move down">
                ↓
              </Btn>
              <Btn onClick={() => patch(n.id, { hidden: !n.hidden })}>
                {n.hidden ? "Hidden" : "Visible"}
              </Btn>
              <Btn tone="danger" onClick={() => setNav(nav.filter((x) => x.id !== n.id))}>
                Remove
              </Btn>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------- blocks -------------------------------- */

const BLOCK_LABELS: Record<Block["type"], string> = {
  hero: "Hero",
  heading: "Section heading",
  richText: "Text",
  cardGrid: "Card grid",
  statStrip: "Stat strip",
  cta: "Call to action",
  productGrid: "Catalog link",
  spacer: "Spacer",
  /* Bespoke sections lifted from the hand-built pages. They render the real
     component, so dropping one into a page gives you the actual scroll film or
     scrollytelling, not an approximation of it. */
  heroFilm: "Scroll film hero",
  channels: "Channel scrollytelling",
  trustBand: "Partner logos band",
};

function makeBlock(type: Block["type"]): Block {
  const id = newId();
  switch (type) {
    case "hero":
      return {
        id,
        type,
        eyebrow: "",
        title: "New hero",
        body: "",
        primaryLabel: "",
        primaryHref: "/products",
      };
    case "heading":
      return { id, type, eyebrow: "", title: "New section", body: "" };
    case "richText":
      return { id, type, body: "Write here. Leave a blank line to start a new paragraph." };
    case "cardGrid":
      return {
        id,
        type,
        columns: 3,
        cards: [
          { id: newId("c"), title: "Card one", body: "Describe it." },
          { id: newId("c"), title: "Card two", body: "Describe it." },
          { id: newId("c"), title: "Card three", body: "Describe it." },
        ],
      };
    case "statStrip":
      return {
        id,
        type,
        stats: [
          { id: newId("s"), value: "18+", label: "Years" },
          { id: newId("s"), value: "500+", label: "Clients" },
        ],
      };
    case "cta":
      return { id, type, title: "Talk to us", body: "", label: "Contact", href: "/contact" };
    case "productGrid":
      return { id, type, category: "" };
    case "heroFilm":
    case "channels":
      // No props: these render fixed sections. Their words are edited under
      // "Text on existing pages" rather than here.
      return { id, type };
    case "trustBand":
      return { id, type, brands: ["HYTERA", "MOTOROLA SOLUTIONS", "KENWOOD"] };
    case "spacer":
      return { id, type, size: "md" };
  }
}

function BlockFields({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  const set = (patch: Record<string, unknown>) => onChange({ ...block, ...patch } as Block);

  switch (block.type) {
    case "hero":
    case "heading":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Eyebrow">
            <input
              className={INPUT}
              value={block.eyebrow ?? ""}
              onChange={(e) => set({ eyebrow: e.target.value })}
            />
          </Field>
          <Field label="Title">
            <input
              className={INPUT}
              value={block.title}
              onChange={(e) => set({ title: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Body">
              <textarea
                className={INPUT}
                rows={2}
                value={block.body ?? ""}
                onChange={(e) => set({ body: e.target.value })}
              />
            </Field>
          </div>
          {block.type === "hero" ? (
            <>
              <Field label="Button label">
                <input
                  className={INPUT}
                  value={block.primaryLabel ?? ""}
                  onChange={(e) => set({ primaryLabel: e.target.value })}
                />
              </Field>
              <Field label="Button links to">
                <input
                  className={INPUT}
                  value={block.primaryHref ?? ""}
                  onChange={(e) => set({ primaryHref: e.target.value })}
                />
              </Field>
            </>
          ) : null}
        </div>
      );

    case "richText":
      return (
        <Field label="Text">
          <textarea
            className={INPUT}
            rows={5}
            value={block.body}
            onChange={(e) => set({ body: e.target.value })}
          />
        </Field>
      );

    case "cardGrid":
      return (
        <div>
          <div className="flex items-center justify-between gap-3">
            <Field label="Columns">
              <select
                className={INPUT}
                value={block.columns ?? 3}
                onChange={(e) => set({ columns: Number(e.target.value) })}
              >
                <option value={2}>2</option>
                <option value={3}>3</option>
                <option value={4}>4</option>
              </select>
            </Field>
            <Btn
              onClick={() =>
                set({ cards: [...block.cards, { id: newId("c"), title: "New card", body: "" }] })
              }
            >
              Add card
            </Btn>
          </div>
          <div className="mt-3 space-y-3">
            {block.cards.map((c, i) => (
              <div key={c.id} className="glass-chip rounded-xl p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    className={INPUT}
                    value={c.title}
                    placeholder="Title"
                    onChange={(e) =>
                      set({
                        cards: block.cards.map((x, j) =>
                          j === i ? { ...x, title: e.target.value } : x,
                        ),
                      })
                    }
                  />
                  <select
                    className={INPUT}
                    value={c.icon ?? ""}
                    onChange={(e) =>
                      set({
                        cards: block.cards.map((x, j) =>
                          j === i ? { ...x, icon: e.target.value } : x,
                        ),
                      })
                    }
                  >
                    <option value="">No icon</option>
                    <option value="radio">Radio</option>
                    <option value="shield">Shield</option>
                    <option value="wrench">Wrench</option>
                    <option value="signal">Signal</option>
                  </select>
                </div>
                <textarea
                  className={`${INPUT} mt-2`}
                  rows={2}
                  value={c.body}
                  placeholder="Body"
                  onChange={(e) =>
                    set({
                      cards: block.cards.map((x, j) =>
                        j === i ? { ...x, body: e.target.value } : x,
                      ),
                    })
                  }
                />
                <div className="mt-2">
                  <Btn
                    tone="danger"
                    onClick={() => set({ cards: block.cards.filter((_, j) => j !== i) })}
                  >
                    Remove card
                  </Btn>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "statStrip":
      return (
        <div>
          <Btn
            onClick={() =>
              set({ stats: [...block.stats, { id: newId("s"), value: "0", label: "Label" }] })
            }
          >
            Add stat
          </Btn>
          <div className="mt-3 space-y-2">
            {block.stats.map((s, i) => (
              <div key={s.id} className="flex flex-wrap items-center gap-2">
                <input
                  className={`${INPUT} max-w-[8rem]`}
                  value={s.value}
                  onChange={(e) =>
                    set({
                      stats: block.stats.map((x, j) =>
                        j === i ? { ...x, value: e.target.value } : x,
                      ),
                    })
                  }
                />
                <input
                  className={`${INPUT} flex-1`}
                  value={s.label}
                  onChange={(e) =>
                    set({
                      stats: block.stats.map((x, j) =>
                        j === i ? { ...x, label: e.target.value } : x,
                      ),
                    })
                  }
                />
                <Btn
                  tone="danger"
                  onClick={() => set({ stats: block.stats.filter((_, j) => j !== i) })}
                >
                  Remove
                </Btn>
              </div>
            ))}
          </div>
        </div>
      );

    case "cta":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title">
            <input
              className={INPUT}
              value={block.title}
              onChange={(e) => set({ title: e.target.value })}
            />
          </Field>
          <Field label="Body">
            <input
              className={INPUT}
              value={block.body ?? ""}
              onChange={(e) => set({ body: e.target.value })}
            />
          </Field>
          <Field label="Button label">
            <input
              className={INPUT}
              value={block.label}
              onChange={(e) => set({ label: e.target.value })}
            />
          </Field>
          <Field label="Button links to">
            <input
              className={INPUT}
              value={block.href}
              onChange={(e) => set({ href: e.target.value })}
            />
          </Field>
        </div>
      );

    case "productGrid":
      return (
        <Field label="Category (optional)">
          <input
            className={INPUT}
            value={block.category ?? ""}
            placeholder="e.g. DMR"
            onChange={(e) => set({ category: e.target.value })}
          />
        </Field>
      );

    case "spacer":
      return (
        <Field label="Size">
          <select
            className={INPUT}
            value={block.size ?? "md"}
            onChange={(e) => set({ size: e.target.value })}
          >
            <option value="sm">Small</option>
            <option value="md">Medium</option>
            <option value="lg">Large</option>
          </select>
        </Field>
      );

    case "heroFilm":
      return <HeroBlockFields block={block} onChange={onChange} />;

    case "trustBand":
      return (
        <Field label="Brand names (one per line)">
          <textarea
            className={INPUT + " w-full resize-y"}
            rows={3}
            value={(block.brands ?? []).join("\n")}
            placeholder={"HYTERA\nMOTOROLA SOLUTIONS\nKENWOOD"}
            onChange={(e) =>
              set({
                brands: e.target.value
                  .split("\n")
                  .map((b) => b.trim())
                  .filter(Boolean),
              })
            }
          />
        </Field>
      );

    case "channels":
      return (
        <p className="text-[12.5px]" style={{ color: "var(--vkt-text-muted)" }}>
          This section renders the channel scrollytelling. Its wording is edited under &ldquo;Text
          on existing pages&rdquo;.
        </p>
      );
  }
}

/* --------------------------------- pages --------------------------------- */

function PageEditor() {
  const [pages, setPages] = useState<Page[] | null>(null);
  const [editing, setEditing] = useState<Page | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  /* Native HTML5 drag rather than a drag library: the list is short, the rows
     are large, and pulling in a dnd dependency for one reorder is not worth the
     bundle. The ↑/↓ buttons stay alongside it - drag is unusable with a
     keyboard, and on a phone a long-press drag fights the page scroll. */
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [brief, setBrief] = useState("");
  const [building, setBuilding] = useState(false);

  const reload = useCallback(() => {
    fetch("/api/site/pages")
      .then((r) => r.json())
      .then((d: { pages: Page[] }) => setPages(d.pages))
      .catch(() => setPages([]));
  }, []);

  useEffect(reload, [reload]);

  const save = async () => {
    if (!editing) return;
    setMsg(null);
    const r = await fetch("/api/site/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const b = (await r.json().catch(() => ({}))) as { error?: string };
    if (!r.ok) {
      setMsg(b.error ?? "Could not save.");
      return;
    }
    setMsg(`Saved. Live at /p/${editing.slug}`);
    reload();
  };

  const build = async () => {
    setBuilding(true);
    setMsg(null);
    try {
      const r = await fetch("/api/site/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief }),
      });
      const d = (await r.json()) as { page?: Omit<Page, "slug">; error?: string };
      if (!r.ok || !d.page) throw new Error(d.error ?? "Could not build the page.");
      // Opens unsaved, with a slug derived from the title, so nothing reaches
      // the site until it is reviewed and explicitly saved.
      setEditing({ ...d.page, slug: slugify(d.page.title) });
      setBrief("");
      setMsg("Draft built. Review it, then save.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not build the page.");
    } finally {
      setBuilding(false);
    }
  };

  const remove = async (slug: string) => {
    await fetch(`/api/site/pages/${encodeURIComponent(slug)}`, { method: "DELETE" });
    if (editing?.slug === slug) setEditing(null);
    reload();
  };

  const setBlock = (i: number, b: Block) =>
    setEditing((p) => (p ? { ...p, blocks: p.blocks.map((x, j) => (j === i ? b : x)) } : p));

  const moveBlock = (i: number, delta: number) =>
    setEditing((p) => {
      if (!p) return p;
      const j = i + delta;
      if (j < 0 || j >= p.blocks.length) return p;
      const copy = [...p.blocks];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return { ...p, blocks: copy };
    });

  if (!pages)
    return (
      <p className="text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
        Loading…
      </p>
    );

  if (!editing) {
    return (
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Pages</h2>
            <p className="mt-1 text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              Pages you create here live at /p/&lt;slug&gt; and are built from blocks.
            </p>
          </div>
          <Btn
            tone="primary"
            onClick={() =>
              setEditing({
                slug: "",
                title: "New page",
                blocks: [makeBlock("hero")],
                published: true,
              })
            }
          >
            New page
          </Btn>
        </div>

        {/* Describe a page and Gemini arranges it from the same block set you
            build with by hand. The result opens as an unsaved DRAFT for review:
            describing a page and publishing one are deliberately not the same
            action. The model cannot emit markup or colour, so the worst case is
            an arrangement you disagree with. */}
        <div className="glass mt-5 p-4">
          <p className="text-[13px] font-semibold">Build a page with AI</p>
          <p className="mt-1 text-[12.5px]" style={{ color: "var(--vkt-text-muted)" }}>
            Describe what the page should cover. It comes back as a draft you can edit before
            saving.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="A page about our TETRA offering for public safety teams"
              className={INPUT + " sm:flex-1"}
              onKeyDown={(e) => {
                if (e.key === "Enter" && brief.trim().length >= 10 && !building) void build();
              }}
            />
            <Btn
              tone="primary"
              disabled={building || brief.trim().length < 10}
              onClick={() => void build()}
            >
              {building ? "Building…" : "Build draft"}
            </Btn>
          </div>
        </div>

        {/* Adopting turns a hand-built page into blocks. The imported blocks
            reproduce exactly what the page already renders, so nothing changes
            visually - it only moves the layout from code into data. Deleting
            the stored page reverts to the hand-built version. */}
        {!pages.some((p) => p.slug === "home") ? (
          <div className="glass mt-5 flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-semibold">Home page</p>
              <p className="mt-1 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
                Import the live home page as blocks so its sections can be reordered, removed or
                added to. It will look exactly the same afterwards, and deleting it here puts the
                original back.
              </p>
            </div>
            <Btn
              tone="primary"
              onClick={async () => {
                const r = await fetch("/api/site/adopt", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ slug: "home" }),
                });
                const d = (await r.json()) as { page?: Page; error?: string };
                if (!r.ok) {
                  setMsg(d.error ?? "Could not adopt the home page");
                  return;
                }
                setMsg("Home page adopted — its sections are editable below.");
                reload();
              }}
            >
              Make home page editable
            </Btn>
          </div>
        ) : null}

        <div className="mt-5 space-y-2">
          {pages.length === 0 ? (
            <p className="glass p-6 text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
              No pages yet. Create one and it appears instantly at its own URL.
            </p>
          ) : (
            pages.map((p) => (
              <div
                key={p.slug}
                className="glass flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.title}</p>
                  <p
                    className="truncate font-mono text-[12px]"
                    style={{ color: "var(--vkt-text-muted)" }}
                  >
                    {p.slug === "home" ? "/" : `/p/${p.slug}`} · {p.blocks.length} block
                    {p.blocks.length === 1 ? "" : "s"}
                    {p.published === false ? " · draft" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Btn onClick={() => setEditing(p)}>Edit</Btn>
                  <a
                    className="inline-flex items-center rounded-full px-4 py-2 text-[13px] font-semibold glass"
                    href={p.slug === "home" ? "/" : `/p/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View
                  </a>
                  <Btn tone="danger" onClick={() => remove(p.slug)}>
                    Delete
                  </Btn>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Btn
          onClick={() => {
            setEditing(null);
            setMsg(null);
          }}
        >
          ← All pages
        </Btn>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => setPreview((v) => !v)}>{preview ? "Edit" : "Preview"}</Btn>
          <Btn tone="primary" onClick={save}>
            Save page
          </Btn>
        </div>
      </div>

      {msg ? (
        <p className="mt-3 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
          {msg}
        </p>
      ) : null}

      {preview ? (
        <div className="glass mt-5 overflow-hidden rounded-2xl">
          <BlocksView blocks={editing.blocks} />
        </div>
      ) : (
        <>
          <div className="glass mt-5 grid gap-3 p-4 sm:grid-cols-3">
            <Field label="Title">
              <input
                className={INPUT}
                value={editing.title}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    slug: editing.slug || slugify(e.target.value),
                  })
                }
              />
            </Field>
            <Field label="URL slug">
              <input
                className={INPUT}
                value={editing.slug}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
              />
            </Field>
            <Field label="Published">
              <select
                className={INPUT}
                value={editing.published === false ? "no" : "yes"}
                onChange={(e) => setEditing({ ...editing, published: e.target.value === "yes" })}
              >
                <option value="yes">Published</option>
                <option value="no">Draft</option>
              </select>
            </Field>
          </div>

          <div className="mt-5 space-y-4">
            {editing.blocks.map((b, i) => (
              <div
                key={b.id}
                className="glass p-4"
                onDragOver={(e) => {
                  if (dragIndex === null) return;
                  e.preventDefault();
                  setOverIndex(i);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex === null || dragIndex === i) return;
                  const next = [...editing.blocks];
                  const [moved] = next.splice(dragIndex, 1);
                  next.splice(i, 0, moved);
                  setEditing({ ...editing, blocks: next });
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                style={
                  overIndex === i && dragIndex !== null && dragIndex !== i
                    ? { outline: "2px solid var(--vkt-red)", outlineOffset: "2px" }
                    : undefined
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      draggable
                      onDragStart={() => setDragIndex(i)}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                      title="Drag to reorder"
                      aria-label="Drag to reorder"
                      className="cursor-grab select-none px-1 text-[15px] active:cursor-grabbing"
                      style={{ color: "var(--vkt-text-faint)" }}
                    >
                      ⠿
                    </span>
                    <p
                      className="font-mono text-[11px] tracking-[0.2em]"
                      style={{ color: "var(--vkt-eyebrow)" }}
                    >
                      {BLOCK_LABELS[b.type].toUpperCase()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Btn onClick={() => moveBlock(i, -1)} disabled={i === 0}>
                      ↑
                    </Btn>
                    <Btn onClick={() => moveBlock(i, 1)} disabled={i === editing.blocks.length - 1}>
                      ↓
                    </Btn>
                    <Btn
                      tone="danger"
                      onClick={() =>
                        setEditing({ ...editing, blocks: editing.blocks.filter((_, j) => j !== i) })
                      }
                    >
                      Remove
                    </Btn>
                  </div>
                </div>
                <div className="mt-3">
                  <BlockFields block={b} onChange={(nb) => setBlock(i, nb)} />
                </div>
              </div>
            ))}
          </div>

          <div className="glass mt-4 flex flex-wrap items-center gap-2 p-4">
            <span className="text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
              Add a block:
            </span>
            {(Object.keys(BLOCK_LABELS) as Block["type"][]).map((t) => (
              <Btn
                key={t}
                onClick={() =>
                  setEditing({ ...editing, blocks: [...editing.blocks, makeBlock(t)] })
                }
              >
                {BLOCK_LABELS[t]}
              </Btn>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* --------------------------------- shell --------------------------------- */

type Tab = "pages" | "content" | "header";

function FullyEditMode() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [configured, setConfigured] = useState(true);
  const [tab, setTab] = useState<Tab>("pages");

  const check = useCallback(() => {
    fetch("/api/site/session")
      .then((r) => r.json())
      .then((d: { authed: boolean; configured: boolean }) => {
        setAuthed(d.authed);
        setConfigured(d.configured);
      })
      .catch(() => setAuthed(false));
  }, []);

  useEffect(check, [check]);

  const tabs = useMemo(
    () => [
      { id: "pages" as const, label: "Pages" },
      { id: "content" as const, label: "Text on existing pages" },
      { id: "header" as const, label: "Header" },
    ],
    [],
  );

  if (authed === null) {
    return (
      <PageShell>
        <div
          className="mx-auto max-w-md px-6 py-32 text-center text-[14px]"
          style={{ color: "var(--vkt-text-muted)" }}
        >
          Checking session…
        </div>
      </PageShell>
    );
  }

  if (!authed) {
    return (
      <PageShell>
        <Login configured={configured} onAuthed={check} />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl px-4 pt-28 pb-24 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p
              className="font-mono text-[10.5px] tracking-[0.28em]"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              FULL EDIT MODE
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Site editor</h1>
          </div>
          <Btn
            onClick={async () => {
              await fetch("/api/site/session", { method: "DELETE" });
              setAuthed(false);
            }}
          >
            Sign out
          </Btn>
        </div>

        <div className="glass mt-6 inline-flex gap-1 rounded-full p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="rounded-full px-4 py-2 text-[13px] font-semibold transition-colors"
              style={
                tab === t.id
                  ? { background: "var(--vkt-red)", color: "#fff" }
                  : { color: "var(--vkt-text-muted)" }
              }
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === "pages" ? <PageEditor /> : tab === "content" ? <ContentEditor /> : <NavEditor />}
        </div>
      </div>
    </PageShell>
  );
}
