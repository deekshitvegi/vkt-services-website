/* VKT product comparison — a Best Buy-style "compare" flow.
 *
 * Cards carry a Compare checkbox that feeds a persistent selection (max 4).
 * A floating glass tray summarises the selection and opens a side-by-side
 * overlay: a sticky-header / sticky-first-column table that lines up brand,
 * category and the real datasheet specs of each product, filling gaps with an
 * honest "—". SSR-safe (state lives in the parent; nothing here reads browser
 * globals at render), dual-theme (CSS vars only) and reduced-motion friendly. */
import { useEffect, type ReactNode } from "react";
import type { Product } from "../../data/products";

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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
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

function RemoveDot({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-white shadow-md transition-transform duration-150 hover:scale-110 active:scale-90"
      style={{ background: "var(--vkt-red)" }}
    >
      <XIcon className="h-2.5 w-2.5" />
    </button>
  );
}

/* ------------------------------ floating tray --------------------------- */

export function CompareTray({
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
    // Sits above the phone tab bar and clears the floating chat button on the
    // right (< lg); centred with room to spare on desktop.
    <div className="fixed inset-x-0 z-[60] flex justify-center pl-4 pr-[84px] lg:px-4 bottom-[calc(env(safe-area-inset-bottom,0px)+96px)] lg:bottom-8">
      <div
        className="glass glass-strong glass-glow vkt-pop flex w-full max-w-2xl items-center gap-3 px-3 py-2.5"
        style={{ borderRadius: 999 }}
      >
        {/* thumbnails (sm+) */}
        <div className="hidden min-w-0 flex-1 items-center gap-2.5 sm:flex">
          {selected.map((p) => (
            <div key={p.id} className="relative shrink-0">
              <Thumb product={p} className="h-11 w-11" />
              <RemoveDot onClick={() => onRemove(p.id)} label={`Remove ${p.name} from comparison`} />
            </div>
          ))}
          {Array.from({ length: MAX_COMPARE - selected.length }).map((_, i) => (
            <div
              key={`ph-${i}`}
              className="hidden h-11 w-11 shrink-0 rounded-xl border border-dashed md:block"
              style={{ borderColor: "var(--vkt-line)" }}
              aria-hidden="true"
            />
          ))}
        </div>

        {/* compact count (mobile) */}
        <div className="flex min-w-0 flex-1 items-center sm:hidden">
          <span className="text-[13px] font-semibold">
            {selected.length} <span style={{ color: "var(--vkt-text-faint)" }}>selected</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="shrink-0 rounded-full px-2 py-1 text-[12.5px] font-medium transition-colors hover:opacity-80"
          style={{ color: "var(--vkt-text-faint)" }}
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onOpen}
          disabled={!canCompare}
          title={canCompare ? undefined : "Select at least 2 products to compare"}
          className="shrink-0 rounded-full px-5 py-2.5 text-[13.5px] font-semibold text-white transition-transform duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
          style={{ background: "var(--vkt-red)", boxShadow: "0 6px 20px rgba(176,30,36,0.35)" }}
        >
          Compare<span className="tabular-nums"> ({selected.length})</span>
        </button>
      </div>
    </div>
  );
}

/* ------------------------------- overlay -------------------------------- */

function ValueCell({ value }: { value: string | undefined }) {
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
  const hasSpecs = specLabels.length > 0;
  const hasClassification = selected.some((p) => p.classification);

  const cellBg = "var(--vkt-bg-elevated)";
  const colStyle = { borderLeft: "1px solid var(--vkt-line)" } as const;

  function AttrRow({ label, render }: { label: string; render: (p: Product) => ReactNode }) {
    return (
      <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
        <th
          scope="row"
          className="sticky left-0 z-10 p-3 text-left align-top text-[12px] font-semibold"
          style={{ background: cellBg, color: "var(--vkt-text-faint)" }}
        >
          {label}
        </th>
        {selected.map((p) => (
          <td key={p.id} className="p-3 align-top text-[13px] leading-relaxed" style={colStyle}>
            {render(p)}
          </td>
        ))}
      </tr>
    );
  }

  return (
    <div className="fixed inset-0 z-[75]">
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }}
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-0 flex items-center justify-center p-3 sm:p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare products"
          className="glass glass-strong vkt-pop relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden"
        >
          {/* header */}
          <div
            className="flex items-center justify-between gap-3 px-5 py-4 sm:px-7"
            style={{ borderBottom: "1px solid var(--vkt-line)" }}
          >
            <div>
              <h2 className="text-[19px] font-bold tracking-tight sm:text-[22px]">Compare products</h2>
              <p className="text-[12.5px]" style={{ color: "var(--vkt-text-faint)" }}>
                {n} of {MAX_COMPARE} selected · scroll for full specifications
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
              style={{ borderRadius: 999 }}
            >
              <XIcon className="h-[18px] w-[18px]" />
            </button>
          </div>

          {/* scroll area (both axes) */}
          <div className="min-h-0 flex-1 overflow-auto" style={{ background: cellBg }}>
            <table className="w-full border-collapse text-left" style={{ minWidth: n >= 3 ? 760 : 560 }}>
              <thead>
                <tr>
                  <th className="sticky left-0 top-0 z-30" style={{ background: cellBg }} aria-hidden="true" />
                  {selected.map((p) => (
                    <th key={p.id} className="sticky top-0 z-20 p-3 align-top" style={{ background: cellBg, ...colStyle }}>
                      <div className="flex flex-col items-center gap-2 text-center">
                        <div className="relative">
                          <Thumb product={p} className="h-24 w-24" />
                          <RemoveDot onClick={() => onRemove(p.id)} label={`Remove ${p.name} from comparison`} />
                        </div>
                        {p.brand ? (
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-red-hot)" }}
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
                <AttrRow label="Category" render={(p) => p.category} />
                <AttrRow label="Type" render={(p) => p.subcategory} />
                {hasClassification ? (
                  <AttrRow label="Class" render={(p) => <ValueCell value={p.classification} />} />
                ) : null}

                {/* specifications */}
                {hasSpecs ? (
                  <>
                    <tr style={{ borderTop: "1px solid var(--vkt-line)" }}>
                      <td
                        colSpan={n + 1}
                        className="sticky left-0 px-3 py-2 font-mono text-[10.5px] tracking-[0.28em]"
                        style={{ background: cellBg, color: "var(--vkt-red-hot)" }}
                      >
                        SPECIFICATIONS
                      </td>
                    </tr>
                    {specLabels.map((label) => (
                      <AttrRow
                        key={label}
                        label={label}
                        render={(p) => <ValueCell value={specValues.get(label)?.get(p.id)} />}
                      />
                    ))}
                  </>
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

                {/* documents / actions */}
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
