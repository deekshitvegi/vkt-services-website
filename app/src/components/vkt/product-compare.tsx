/* VKT product comparison — a Best Buy-style "compare" flow.
 *
 * Selection lives in the catalog (max 4). It is surfaced by CompareStrip, a
 * slim panel that sits INSIDE the sticky filter bar (not a floating bottom bar
 * that fights the phone tab bar / chat button) and shows each picked product as
 * a real thumbnail you can see and remove on any screen size. CompareOverlay is
 * the side-by-side view: a sticky-header / sticky-first-column table lining up
 * brand, category and the real datasheet specs, with an honest "—" for gaps and
 * a "differences only" filter. SSR-safe, dual-theme (CSS vars), reduced-motion
 * friendly. */
import { useEffect, useState, type ReactNode } from "react";
import type { Product } from "../../data/products";
import { useGlassBarLens } from "./liquid-lens";

export const MAX_COMPARE = 4;

/* Same soft light tile the catalog uses so product shots read consistently. */
const TILE_BG = "linear-gradient(155deg, #f6f6f7 0%, #e4e4e8 100%)";

function enquireHref(p: Product) {
  return `mailto:vktechn@gmail.com?subject=${encodeURIComponent(
    `Enquiry: ${p.name}`,
  )}&body=${encodeURIComponent(
    `Hello VKT Services,\n\nI would like more information / a quote for the ${p.name} (${p.category} / ${p.subcategory}).\n\nThank you.`,
  )}`;
}

function XIcon({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

function Thumb({ product, className = "" }: { product: Product; className?: string }) {
  return (
    <div
      className={`flex items-center justify-center overflow-hidden rounded-xl ${className}`}
      style={{ background: TILE_BG, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.06)" }}
    >
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          className="max-h-[82%] max-w-[82%] object-contain"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      ) : (
        <span className="px-1 text-center text-[9px] leading-tight" style={{ color: "#9b9ba3" }}>
          No image
        </span>
      )}
    </div>
  );
}

function RemoveDot({
  onClick,
  label,
  size = "h-5 w-5",
}: {
  onClick: () => void;
  label: string;
  size?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`absolute -right-1.5 -top-1.5 flex ${size} items-center justify-center rounded-full text-white shadow-md transition-transform duration-150 hover:scale-110 active:scale-90`}
      style={{ background: "var(--vkt-red)" }}
    >
      <XIcon className="h-2.5 w-2.5" />
    </button>
  );
}

/* -------- selection strip (lives inside the sticky filter bar) ---------- */

export function CompareStrip({
  selected,
  onOpen,
  onRemove,
  onClear,
}: {
  selected: Product[];
  onOpen: () => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  if (selected.length === 0) return null;
  const canCompare = selected.length >= 2;
  return (
    <div className="mt-3 border-t pt-3" style={{ borderColor: "var(--vkt-line)" }}>
      <div className="flex items-center justify-between gap-2">
        <p
          className="text-[11px] font-semibold tracking-[0.14em]"
          style={{ color: "var(--vkt-text-muted)" }}
        >
          COMPARING <span style={{ color: "var(--vkt-eyebrow)" }}>{selected.length}</span>
          <span style={{ color: "var(--vkt-text-faint)" }}> / {MAX_COMPARE}</span>
        </p>
        <button
          type="button"
          onClick={onClear}
          className="rounded-full px-2 py-0.5 text-[12px] font-medium transition-colors hover:opacity-75"
          style={{ color: "var(--vkt-text-faint)" }}
        >
          Clear all
        </button>
      </div>

      <div className="mt-2 flex items-start gap-2.5">
        {/* selected products, always visible as thumbnails (scrolls if needed) */}
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {selected.map((p) => (
            <div key={p.id} className="relative shrink-0">
              <Thumb product={p} className="h-[54px] w-[54px]" />
              <RemoveDot
                onClick={() => onRemove(p.id)}
                label={`Remove ${p.name} from comparison`}
              />
            </div>
          ))}
          {Array.from({ length: MAX_COMPARE - selected.length }).map((_, i) => (
            <div
              key={`ph-${i}`}
              className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-xl border border-dashed text-[16px] font-light"
              style={{ borderColor: "var(--vkt-line)", color: "var(--vkt-text-faint)" }}
              aria-hidden="true"
            >
              +
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpen}
          disabled={!canCompare}
          title={canCompare ? undefined : "Select at least 2 products to compare"}
          className="shrink-0 self-center rounded-full px-5 py-3 text-[13px] font-semibold text-white transition-transform duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
          style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
        >
          Compare
        </button>
      </div>
    </div>
  );
}

/* ------------------------------- overlay -------------------------------- */

type Row = { label: string; values: string[]; differs: boolean };

function rowDiffers(values: string[]) {
  return new Set(values.map((v) => v || "—")).size > 1;
}

function ValueCell({ value }: { value: string }) {
  if (!value) return <span style={{ color: "var(--vkt-text-faint)" }}>—</span>;
  return <>{value}</>;
}

export function CompareOverlay({
  selected,
  onClose,
  onRemove,
}: {
  selected: Product[];
  onClose: () => void;
  onRemove: (id: string) => void;
}) {
  const [diffOnly, setDiffOnly] = useState(false);

  // Liquid-glass refraction on the overlay panel.
  const { ref: panelRef, filter: panelLens } = useGlassBarLens({ strength: 18, rimFraction: 0.1 });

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

  const n = selected.length;

  // Union of real datasheet spec labels across the selected products, in order
  // of first appearance. Products without a real datasheet contribute nothing
  // (their cells fall back to "—") rather than padding the table with guesses.
  const specLabels: string[] = [];
  const specValues = new Map<string, Map<string, string>>();
  for (const p of selected) {
    for (const g of p.specs ?? []) {
      for (const it of g.items) {
        if (!specValues.has(it.label)) {
          specValues.set(it.label, new Map());
          specLabels.push(it.label);
        }
        specValues.get(it.label)!.set(p.id, it.value);
      }
    }
  }

  const hasClassification = selected.some((p) => p.classification);
  const attrRows: Row[] = [
    { label: "Category", values: selected.map((p) => p.category) },
    { label: "Type", values: selected.map((p) => p.subcategory) },
    ...(hasClassification
      ? [{ label: "Class", values: selected.map((p) => p.classification ?? "") }]
      : []),
  ].map((r) => ({ ...r, differs: rowDiffers(r.values) }));

  const specRows: Row[] = specLabels.map((label) => {
    const values = selected.map((p) => specValues.get(label)?.get(p.id) ?? "");
    return { label, values, differs: rowDiffers(values) };
  });

  const visibleAttr = diffOnly ? attrRows.filter((r) => r.differs) : attrRows;
  const visibleSpecs = diffOnly ? specRows.filter((r) => r.differs) : specRows;
  const hasSpecs = specRows.length > 0;

  const cellBg = "var(--vkt-bg-elevated)";
  const colStyle = { borderLeft: "1px solid var(--vkt-line)" } as const;

  function DataRow({ row }: { row: Row }) {
    return (
      <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
        <th
          scope="row"
          className="sticky left-0 z-10 p-3 text-left align-top text-[12px] font-semibold"
          style={{ background: cellBg, color: "var(--vkt-text-faint)" }}
        >
          {row.label}
        </th>
        {row.values.map((v, i) => (
          <td
            key={i}
            className="p-3 align-top text-[13px] leading-relaxed"
            style={{ ...colStyle, color: row.differs && v ? "var(--vkt-text)" : undefined }}
          >
            <ValueCell value={v} />
          </td>
        ))}
      </tr>
    );
  }

  return (
    <div className="fixed inset-0 z-[75]">
      <div
        className="absolute inset-0"
        style={{
          background: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
        }}
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-6">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Compare products"
          className="glass glass-strong vkt-pop relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden"
        >
          {panelLens}
          {/* header */}
          <div
            className="flex items-center justify-between gap-3 px-5 py-4 sm:px-7"
            style={{ borderBottom: "1px solid var(--vkt-line)" }}
          >
            <div className="min-w-0">
              <h2 className="text-[19px] font-bold tracking-tight sm:text-[22px]">
                Compare products
              </h2>
              <p className="truncate text-[12.5px]" style={{ color: "var(--vkt-text-faint)" }}>
                {n} of {MAX_COMPARE} selected · swipe sideways for all specs
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {hasSpecs ? (
                <button
                  type="button"
                  onClick={() => setDiffOnly((v) => !v)}
                  aria-pressed={diffOnly}
                  className="hidden rounded-full px-3.5 py-2 text-[12.5px] font-semibold transition-colors duration-150 sm:inline-flex"
                  style={
                    diffOnly
                      ? { background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }
                      : { color: "var(--vkt-text-muted)", border: "1px solid var(--vkt-line)" }
                  }
                >
                  Differences only
                </button>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison"
                className="glass flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
                style={{ borderRadius: 999 }}
              >
                <XIcon className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>

          {/* mobile differences toggle */}
          {hasSpecs ? (
            <div className="px-5 pt-3 sm:hidden" style={{ background: cellBg }}>
              <button
                type="button"
                onClick={() => setDiffOnly((v) => !v)}
                aria-pressed={diffOnly}
                className="inline-flex w-full items-center justify-center rounded-full px-3.5 py-2 text-[12.5px] font-semibold"
                style={
                  diffOnly
                    ? { background: "var(--vkt-red-soft)", color: "var(--vkt-eyebrow)" }
                    : { color: "var(--vkt-text-muted)", border: "1px solid var(--vkt-line)" }
                }
              >
                {diffOnly ? "Showing differences only" : "Show differences only"}
              </button>
            </div>
          ) : null}

          {/* scroll area (both axes) */}
          <div className="min-h-0 flex-1 overflow-auto" style={{ background: cellBg }}>
            <table
              className="w-full border-collapse text-left"
              style={{ minWidth: n >= 3 ? 760 : 560 }}
            >
              <thead>
                <tr>
                  <th
                    className="sticky left-0 top-0 z-30"
                    style={{ background: cellBg }}
                    aria-hidden="true"
                  />
                  {selected.map((p) => (
                    <th
                      key={p.id}
                      className="sticky top-0 z-20 p-3 align-top"
                      style={{ background: cellBg, ...colStyle }}
                    >
                      <div className="flex flex-col items-center gap-2 text-center">
                        <div className="relative">
                          <Thumb product={p} className="h-24 w-24" />
                          <RemoveDot
                            onClick={() => onRemove(p.id)}
                            label={`Remove ${p.name} from comparison`}
                          />
                        </div>
                        {p.brand ? (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            style={{
                              background: "var(--vkt-red-soft)",
                              color: "var(--vkt-eyebrow)",
                            }}
                          >
                            {p.brand}
                          </span>
                        ) : null}
                        <span className="text-[13px] font-semibold leading-snug">{p.name}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleAttr.map((r) => (
                  <DataRow key={r.label} row={r} />
                ))}

                {/* specifications */}
                {hasSpecs ? (
                  visibleSpecs.length > 0 ? (
                    <>
                      <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
                        <td
                          colSpan={n + 1}
                          className="sticky left-0 px-3 py-2 font-mono text-[10.5px] tracking-[0.28em]"
                          style={{ background: cellBg, color: "var(--vkt-eyebrow)" }}
                        >
                          SPECIFICATIONS
                        </td>
                      </tr>
                      {visibleSpecs.map((r) => (
                        <DataRow key={r.label} row={r} />
                      ))}
                    </>
                  ) : (
                    <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
                      <td
                        colSpan={n + 1}
                        className="p-3 text-[12.5px]"
                        style={{ background: cellBg, color: "var(--vkt-text-faint)" }}
                      >
                        These products share the same values on every listed spec.
                      </td>
                    </tr>
                  )
                ) : (
                  <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
                    <td
                      colSpan={n + 1}
                      className="p-3 text-[12.5px]"
                      style={{ background: cellBg, color: "var(--vkt-text-faint)" }}
                    >
                      Detailed datasheets for these products are available on request — download a
                      brochure below or contact VKT.
                    </td>
                  </tr>
                )}

                {/* documents / actions (always shown) */}
                <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 p-3 text-left align-top text-[12px] font-semibold"
                    style={{ background: cellBg, color: "var(--vkt-text-faint)" }}
                  >
                    Documents
                  </th>
                  {selected.map((p) => (
                    <td key={p.id} className="p-3 align-top" style={colStyle}>
                      <div className="flex flex-col items-start gap-2">
                        {p.brochureUrl ? (
                          <a
                            href={p.brochureUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold text-white transition-transform duration-150 active:scale-95"
                            style={{ background: "var(--vkt-red)" }}
                          >
                            Brochure
                          </a>
                        ) : (
                          <span className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
                            On request
                          </span>
                        )}
                        <a
                          href={enquireHref(p)}
                          className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold"
                          style={{ borderRadius: 999 }}
                        >
                          Enquire
                        </a>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
