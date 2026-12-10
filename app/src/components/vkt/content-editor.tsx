/* Edits the words on the hand-built pages (home, about, solutions, support).
 *
 * Those pages are bespoke React and stay that way - converting them into
 * generic blocks would throw away the scroll film, the scrollytelling channels
 * and the tilt cards, which are the parts worth keeping. So this edits COPY
 * only: every string is declared in lib/site/content-registry.ts, the component
 * renders it through useContent, and an override is stored per key.
 *
 * Clearing a field DELETES the override rather than storing an empty string,
 * which is why the shipped wording is always shown underneath - it is both the
 * placeholder and the thing you get back when you reset.
 */
import { useEffect, useMemo, useState } from "react";

import { contentGroups } from "../../lib/site/content-registry";
import { invalidateContent } from "../../lib/site/use-content";

const INPUT =
  "rounded-xl px-3 py-2.5 text-[14px] outline-none focus:ring-2 focus:ring-[var(--vkt-red)]";

const inputStyle: React.CSSProperties = {
  background: "var(--vkt-bg-elevated)",
  border: "1px solid var(--vkt-line)",
  color: "var(--vkt-text)",
};

export function ContentEditor() {
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetch("/api/site/content")
      .then((r) => r.json())
      .then((d: { content?: Record<string, string> }) => {
        setSaved(d.content ?? {});
        setDraft(d.content ?? {});
      })
      .catch(() => setSaved({}));
  }, []);

  const dirty = useMemo(() => {
    if (!saved) return [];
    const keys = new Set([...Object.keys(saved), ...Object.keys(draft)]);
    return [...keys].filter((k) => (saved[k] ?? "") !== (draft[k] ?? ""));
  }, [saved, draft]);

  async function save() {
    if (!dirty.length) return;
    setBusy(true);
    setMsg(null);
    try {
      /* Send only what changed, and send "" for cleared fields so the server
         deletes those keys instead of storing a blank string. */
      const patch: Record<string, string> = {};
      for (const k of dirty) patch[k] = draft[k] ?? "";
      const r = await fetch("/api/site/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: patch }),
      });
      const d = (await r.json()) as { content?: Record<string, string>; error?: string };
      if (!r.ok) throw new Error(d.error ?? "Save failed");
      setSaved(d.content ?? {});
      setDraft(d.content ?? {});
      invalidateContent();
      setMsg(`Saved ${dirty.length} change${dirty.length === 1 ? "" : "s"}.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  if (!saved) {
    return (
      <p className="text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
        Loading copy…
      </p>
    );
  }

  const q = filter.trim().toLowerCase();

  return (
    <div>
      <div className="glass flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Find text…"
          className={INPUT + " sm:flex-1"}
          style={inputStyle}
          aria-label="Filter editable text"
        />
        <div className="flex items-center gap-3">
          <p className="text-[12.5px]" style={{ color: "var(--vkt-text-faint)" }}>
            {dirty.length ? `${dirty.length} unsaved` : "No changes"}
          </p>
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy || !dirty.length}
            className="shrink-0 rounded-full px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
            style={{ background: "var(--vkt-red)" }}
          >
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {msg ? (
        <p className="mt-3 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
          {msg}
        </p>
      ) : null}

      {contentGroups().map(({ group, entries }) => {
        const rows = entries.filter(
          (e) =>
            !q ||
            e.label.toLowerCase().includes(q) ||
            e.fallback.toLowerCase().includes(q) ||
            (draft[e.key] ?? "").toLowerCase().includes(q),
        );
        if (!rows.length) return null;
        return (
          <section key={group} className="mt-8">
            <p
              className="font-mono text-[10.5px] tracking-[0.28em]"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              {group.toUpperCase()}
            </p>
            <div className="mt-3 flex flex-col gap-4">
              {rows.map((e) => {
                const value = draft[e.key] ?? "";
                const overridden = Boolean(value.trim());
                return (
                  <div key={e.key} className="glass p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-[13px] font-semibold" htmlFor={e.key}>
                        {e.label}
                      </label>
                      {overridden ? (
                        <button
                          type="button"
                          onClick={() => setDraft((d) => ({ ...d, [e.key]: "" }))}
                          className="text-[12px] font-medium underline"
                          style={{ color: "var(--vkt-text-muted)" }}
                        >
                          Reset to original
                        </button>
                      ) : null}
                    </div>
                    {e.multiline ? (
                      <textarea
                        id={e.key}
                        rows={3}
                        value={value}
                        placeholder={e.fallback}
                        onChange={(ev) => setDraft((d) => ({ ...d, [e.key]: ev.target.value }))}
                        className={INPUT + " mt-2 w-full resize-y"}
                        style={inputStyle}
                      />
                    ) : (
                      <input
                        id={e.key}
                        value={value}
                        placeholder={e.fallback}
                        onChange={(ev) => setDraft((d) => ({ ...d, [e.key]: ev.target.value }))}
                        className={INPUT + " mt-2 w-full"}
                        style={inputStyle}
                      />
                    )}
                    <p className="mt-2 text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
                      {overridden ? "Original: " : "Currently showing: "}
                      {e.fallback}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
