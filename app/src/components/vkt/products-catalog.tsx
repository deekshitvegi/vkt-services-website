/* VKT products catalog — search, category / subcategory filtering, glass tilt
 * cards and a liquid-glass product detail panel (specs + brochure slot).
 * SSR-safe: state is plain React (no browser globals at module/render level);
 * the detail panel only mounts client-side (openId is null on the server).
 * Reduced-motion friendly (tilt + transitions self-disable). */
import { useEffect, useMemo, useState } from "react";
import { TiltCard } from "./chrome";
import { ClientOnly, SmoothScrollBox } from "./motion";
import { ModelViewer } from "./model-viewer";
import { CompareStrip, CompareOverlay, MAX_COMPARE } from "./product-compare";
import {
  categoriesForList,
  categoryCount,
  getProduct,
  searchProducts,
  subcategoriesFor,
  type Category,
  type Product,
} from "../../data/products";
import { hasFullSpecs, productFaqs, productSpecs } from "../../lib/catalog/enrich";

/* --------------------------------- icons -------------------------------- */

const ic = "h-[18px] w-[18px]";
function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={ic}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  );
}
function IconClose({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}
function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}
function IconDoc() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <path d="M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </svg>
  );
}
function IconPhoto({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="M4 17l4.5-4.5a2 2 0 0 1 2.7 0L16 17M14 14l1.7-1.7a2 2 0 0 1 2.7 0L21 14" />
    </svg>
  );
}
function IconMail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="M4 7l8 6 8-6" />
    </svg>
  );
}

/* ------------------------------ image stage ----------------------------- */

/* Product shots come with mixed backgrounds (some transparent cutouts, some on
 * white sweeps). A soft light tile presents them consistently and reads as a
 * clean catalog photo in both themes. */
const TILE_BG = "linear-gradient(155deg, #f6f6f7 0%, #e4e4e8 100%)";

function ProductStage({
  product,
  eager = false,
  className = "",
  imgClass = "",
}: {
  product: Product;
  eager?: boolean;
  className?: string;
  imgClass?: string;
}) {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: TILE_BG, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.06)" }}
    >
      {product.image ? (
        <img
          src={product.image}
          alt={product.name}
          className={`object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.16)] ${imgClass}`}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2" style={{ color: "#9b9ba3" }}>
          <IconPhoto />
          <span className="text-[11px] tracking-wide">Image coming soon</span>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- card ----------------------------------- */

function ProductCard({
  product,
  onOpen,
  eager,
  comparing,
  onToggleCompare,
  compareDisabled,
}: {
  product: Product;
  onOpen: (id: string) => void;
  eager: boolean;
  comparing: boolean;
  onToggleCompare: () => void;
  compareDisabled: boolean;
}) {
  return (
    <TiltCard className="glass glass-glow relative flex h-full flex-col" maxTilt={6}>
      <button
        type="button"
        onClick={() => onOpen(product.id)}
        className="group flex flex-1 flex-col px-4 pb-2 pt-4 text-left"
      >
        <div className="relative h-40 rounded-[18px] sm:h-44">
          <ProductStage
            product={product}
            eager={eager}
            className="h-full w-full rounded-[18px]"
            imgClass="max-h-[78%] max-w-[80%] transition-transform duration-500 group-hover:scale-[1.06]"
          />
          {product.brand ? (
            <span
              className="absolute left-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-wide"
              style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-red-hot)" }}
            >
              {product.brand}
            </span>
          ) : null}
          <div className="absolute right-2 top-2 flex items-center gap-1">
            {product.brochureUrl ? (
              <span
                className="glass inline-flex items-center gap-1 px-2 py-1 text-[9.5px] font-semibold tracking-wide"
                style={{ borderRadius: 999, color: "var(--vkt-text)" }}
                title="Datasheet / brochure available"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                  <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
                  <path d="M14 3v5h5M9 13h6M9 17h6" />
                </svg>
                PDF
              </span>
            ) : null}
            {product.model3d ? (
              <span
                className="glass inline-flex items-center gap-1 px-2 py-1 text-[9.5px] font-semibold tracking-wide"
                style={{ borderRadius: 999, color: "var(--vkt-text)" }}
                title="Interactive 3D preview available"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-3">
                  <path d="M12 2.5l8 4.5v9l-8 4.5-8-4.5v-9l8-4.5z" />
                  <path d="M12 2.5v19M4 7l8 4.5L20 7" />
                </svg>
                3D
              </span>
            ) : null}
          </div>
        </div>
        <div className="mt-3 flex flex-1 flex-col">
          <p className="text-[10px] font-medium tracking-[0.16em] uppercase" style={{ color: "var(--vkt-text-faint)" }}>
            {product.subcategory}
          </p>
          <h3 className="mt-1 text-[14.5px] leading-snug font-semibold">{product.name}</h3>
          <span
            className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            style={{ color: "var(--vkt-red-hot)" }}
          >
            View details
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>
      </button>

      {/* compare toggle — sibling of the open-detail button (never nested) */}
      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={onToggleCompare}
          disabled={compareDisabled}
          aria-pressed={comparing}
          title={compareDisabled ? `Compare up to ${MAX_COMPARE} products at a time` : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-[12px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45"
          style={
            comparing
              ? { background: "var(--vkt-red-soft)", color: "var(--vkt-red-hot)" }
              : { color: "var(--vkt-text-faint)", border: "1px solid var(--vkt-line)" }
          }
        >
          <span
            className="flex h-4 w-4 items-center justify-center rounded-[5px]"
            style={
              comparing
                ? { background: "var(--vkt-red)", color: "#fff" }
                : { border: "1.5px solid var(--vkt-text-faint)" }
            }
          >
            {comparing ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-2.5 w-2.5">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            ) : null}
          </span>
          {comparing ? "Added to compare" : "Compare"}
        </button>
      </div>
    </TiltCard>
  );
}

/* ------------------------------ detail panel ---------------------------- */

function ProductDetail({
  product,
  products,
  onClose,
  onOpen,
}: {
  product: Product;
  products: Product[];
  onClose: () => void;
  onOpen: (id: string) => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const related = (product.related ?? [])
    .map((id) => getProduct(products, id))
    .filter((p): p is Product => Boolean(p));

  const specs = productSpecs(product);
  const fullSpecs = hasFullSpecs(product);
  const faqs = productFaqs(product);

  const has3d = Boolean(product.model3d);
  const [show3d, setShow3d] = useState(false);
  useEffect(() => setShow3d(false), [product.id]); // reset when switching product

  // In-page PDF preview so it never depends on the browser's download setting.
  const [preview, setPreview] = useState(false);
  useEffect(() => setPreview(false), [product.id]);
  // Brochures under /generated/ are compiled by us, not official manufacturer PDFs.
  const brochureGenerated =
    Boolean(product.brochureUrl) && product.brochureUrl!.includes("/generated/");

  const enquire = `mailto:vktechn@gmail.com?subject=${encodeURIComponent(
    `Enquiry: ${product.name}`,
  )}&body=${encodeURIComponent(
    `Hello VKT Services,\n\nI would like more information / a quote for the ${product.name} (${product.category} / ${product.subcategory}).\n\nThank you.`,
  )}`;

  return (
    <div className="fixed inset-0 z-[70]">
      {/* dim backdrop (visual; clicks handled by the scroll box's empty area) */}
      <div
        className="absolute inset-0"
        style={{
          background: "rgba(0,0,0,0.55)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
        }}
        aria-hidden="true"
      />
      {/* smooth-scrolling overlay */}
      <SmoothScrollBox
        className="absolute inset-0"
        contentClassName="flex min-h-full items-start justify-center p-4 sm:p-6"
        onEmptyClick={onClose}
      >
        {/* panel */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          className="glass glass-strong vkt-pop relative z-10 my-4 w-full max-w-4xl p-5 sm:p-8"
        >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="glass absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95"
          style={{ borderRadius: 999 }}
        >
          <IconClose />
        </button>

        <div className="grid gap-7 md:grid-cols-2 md:items-start">
          {/* image / 3D stage — balanced height (not stretched to the text column) */}
          <div className="relative h-72 rounded-[22px] sm:h-96 md:h-[30rem]">
            {has3d && show3d ? (
              // data-lenis-prevent: let model-viewer own the wheel (zoom) so the
              // modal doesn't scroll while you zoom the 3D model
              <div data-lenis-prevent className="relative h-full w-full overflow-hidden rounded-[22px]" style={{ background: TILE_BG }}>
                <ClientOnly
                  fallback={<ProductStage product={product} eager className="h-full w-full rounded-[22px]" imgClass="max-h-[80%] max-w-[82%]" />}
                >
                  <ModelViewer src={product.model3d as string} poster={product.image} alt={product.name} />
                </ClientOnly>
                {product.model3dApprox ? (
                  <span className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ background: "rgba(0,0,0,0.55)", color: "#fff" }}>
                    3D preview · approximate
                  </span>
                ) : null}
              </div>
            ) : (
              <ProductStage
                product={product}
                eager
                className="h-full w-full rounded-[22px]"
                imgClass="max-h-[80%] max-w-[82%]"
              />
            )}

            {has3d ? (
              <div
                className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 rounded-full p-1"
                style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
              >
                {[
                  { key: false, label: "Photo" },
                  { key: true, label: "3D" },
                ].map((opt) => {
                  const active = show3d === opt.key;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setShow3d(opt.key)}
                      className="rounded-full px-4 py-1.5 text-[12px] font-semibold transition-colors duration-150"
                      style={active ? { background: "var(--vkt-red)", color: "#fff" } : { color: "rgba(255,255,255,0.75)" }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* info */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {product.brand ? (
                <span className="rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "var(--vkt-red-soft)", color: "var(--vkt-red-hot)" }}>
                  {product.brand}
                </span>
              ) : null}
              <span className="text-[11px] font-medium tracking-wide" style={{ color: "var(--vkt-text-faint)" }}>
                {product.category} <span aria-hidden="true">/</span> {product.subcategory}
              </span>
            </div>

            <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-[28px]">{product.name}</h2>
            {product.tagline ? (
              <p className="mt-1 text-[14px] font-medium" style={{ color: "var(--vkt-red-hot)" }}>
                {product.tagline}
              </p>
            ) : null}

            <p className="mt-4 text-[14.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
              {product.description}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              {product.brochureUrl ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPreview(true)}
                    className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold text-white transition-transform duration-150 active:scale-[0.96]"
                    style={{ background: "var(--vkt-red)", boxShadow: "0 6px 24px rgba(176,30,36,0.4)" }}
                  >
                    <IconDoc />
                    Preview brochure
                  </button>
                  <a
                    href={product.brochureUrl}
                    download
                    className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold transition-transform duration-150 active:scale-[0.96]"
                    style={{ borderRadius: 999 }}
                  >
                    <IconDownload />
                    Download
                  </a>
                </>
              ) : (
                <span className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13.5px] font-medium" style={{ color: "var(--vkt-text-muted)" }}>
                  Brochure available on request
                </span>
              )}
              <a
                href={enquire}
                className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold transition-transform duration-150 active:scale-[0.96]"
                style={{ borderRadius: 999 }}
              >
                <IconMail />
                Enquire
              </a>
            </div>

            {brochureGenerated ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                  <path d="M12 9v4M12 17h.01M10.3 3.9l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0z" />
                </svg>
                AI-compiled reference sheet. Verify key specs with VKT before purchase.
              </p>
            ) : null}
          </div>
        </div>

        {/* highlights */}
        {product.highlights && product.highlights.length > 0 ? (
          <div className="reveal-on-scroll mt-8">
            <p className="font-mono text-[11px] tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
              HIGHLIGHTS
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {product.highlights.map((h) => (
                <div key={h.title} className="glass rounded-2xl p-4">
                  <p className="text-[13.5px] font-semibold">{h.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
                    {h.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* specifications */}
        <div className="reveal-on-scroll mt-8">
          <p className="font-mono text-[11px] tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
            SPECIFICATIONS
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {specs.map((group) => (
              <div key={group.group} className="glass rounded-2xl p-4">
                <p className="text-[13px] font-semibold tracking-wide">{group.group}</p>
                <dl className="mt-3 space-y-2">
                  {group.items.map((it) => (
                    <div key={it.label} className="flex justify-between gap-4 border-b pb-2 last:border-0 last:pb-0" style={{ borderColor: "var(--vkt-line)" }}>
                      <dt className="text-[12.5px]" style={{ color: "var(--vkt-text-faint)" }}>{it.label}</dt>
                      <dd className="text-right text-[12.5px] font-medium">{it.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
          {!fullSpecs ? (
            <p className="mt-3 text-[12.5px]" style={{ color: "var(--vkt-text-faint)" }}>
              A full technical datasheet for the {product.name} is available on request — download the brochure above or contact our team.
            </p>
          ) : null}
        </div>

        {/* FAQ */}
        <div className="reveal-on-scroll mt-8">
          <p className="font-mono text-[11px] tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
            FREQUENTLY ASKED
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            {faqs.map((f) => (
              <details key={f.q} className="glass rounded-2xl p-4 [&_svg]:open:rotate-45">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13.5px] font-semibold">
                  {f.q}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-4 w-4 shrink-0 transition-transform duration-300" style={{ color: "var(--vkt-red-hot)" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </summary>
                <p className="mt-2.5 text-[13px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
                  {f.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        {/* accessories */}
        {product.accessories ? (
          <div className="reveal-on-scroll mt-8 grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-2xl p-4">
              <p className="text-[13px] font-semibold">Standard accessories</p>
              <ul className="mt-3 space-y-1.5">
                {product.accessories.standard.map((a) => (
                  <li key={a} className="flex items-start gap-2 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
                    <span className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full" style={{ background: "var(--vkt-red-hot)" }} />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass rounded-2xl p-4">
              <p className="text-[13px] font-semibold">Optional accessories</p>
              <ul className="mt-3 space-y-1.5">
                {product.accessories.optional.map((a) => (
                  <li key={a} className="flex items-start gap-2 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
                    <span className="mt-1.5 inline-block h-1 w-1 shrink-0 rounded-full" style={{ background: "var(--vkt-text-faint)" }} />
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {/* related */}
        {related.length > 0 ? (
          <div className="reveal-on-scroll mt-8">
            <p className="font-mono text-[11px] tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
              RELATED PRODUCTS
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {related.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onOpen(r.id)}
                  className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-transform duration-150 hover:scale-[1.03] active:scale-95"
                  style={{ borderRadius: 999 }}
                >
                  {r.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        </div>
      </SmoothScrollBox>

      {/* in-page PDF viewer — never depends on the browser's download setting */}
      {preview && product.brochureUrl ? (
        <div
          className="absolute inset-0 z-[80] flex flex-col"
          style={{ background: "rgba(0,0,0,0.82)", backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }}
        >
          <div
            className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6"
            style={{ borderBottom: "1px solid rgba(255,255,255,0.14)" }}
          >
            <p className="min-w-0 flex-1 truncate text-[14px] font-semibold text-white">
              {product.name} — brochure
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={product.brochureUrl}
                download
                className="glass rounded-full px-3.5 py-2 text-[12.5px] font-semibold"
                style={{ borderRadius: 999, color: "#fff" }}
              >
                Download
              </a>
              <a
                href={product.brochureUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass hidden rounded-full px-3.5 py-2 text-[12.5px] font-semibold sm:inline-flex"
                style={{ borderRadius: 999, color: "#fff" }}
              >
                Open in new tab
              </a>
              <button
                type="button"
                onClick={() => setPreview(false)}
                aria-label="Close preview"
                className="glass flex h-9 w-9 items-center justify-center rounded-full"
                style={{ borderRadius: 999, color: "#fff" }}
              >
                <IconClose className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
          <iframe
            title={`${product.name} brochure`}
            src={product.brochureUrl}
            className="w-full min-h-0 flex-1"
            style={{ border: "none", background: "#fff" }}
          />
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------- catalog -------------------------------- */

export function ProductsCatalog({ products }: { products: Product[] }) {
  const [category, setCategory] = useState<Category | "All">("All");
  const [subcategory, setSubcategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  // Comparison selection (Best Buy-style). Stored as ids so it survives filter
  // changes; stale ids (e.g. after an admin edit) drop out when we resolve them.
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const compareProducts = useMemo(
    () => compareIds.map((id) => getProduct(products, id)).filter((p): p is Product => Boolean(p)),
    [compareIds, products],
  );

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= MAX_COMPARE
          ? prev
          : [...prev, id],
    );
  }

  function removeFromCompare(id: string) {
    setCompareIds((prev) => {
      const next = prev.filter((x) => x !== id);
      if (next.length < 2) setCompareOpen(false); // nothing left to compare
      return next;
    });
  }

  // Tabs follow the live data: known categories first, then admin-created ones.
  const categoryTabs = useMemo(
    () => [
      { key: "All" as const, label: "All" },
      ...categoriesForList(products).map((c) => ({ key: c, label: c })),
    ],
    [products],
  );

  const results = useMemo(
    () => searchProducts(products, query, { category, subcategory }),
    [products, query, category, subcategory],
  );

  const subs = category === "All" ? [] : subcategoriesFor(products, category);
  const open = openId ? getProduct(products, openId) : undefined;

  function selectCategory(next: Category | "All") {
    setCategory(next);
    setSubcategory("All");
  }

  return (
    <div>
      {/* filter bar */}
      <div className="sticky top-[84px] z-30 -mx-4 px-4 py-3 sm:top-[92px]">
        <div className="glass glass-strong mx-auto max-w-6xl p-3 sm:p-4">
          {/* search */}
          <div className="flex items-center gap-3 rounded-full px-4 py-2.5" style={{ background: "var(--vkt-red-soft)" }}>
            <span style={{ color: "var(--vkt-text-muted)" }}>
              <IconSearch />
            </span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${products.length} products, brands and models`}
              className="w-full bg-transparent text-[14px] outline-none placeholder:opacity-60"
              style={{ color: "var(--vkt-text)" }}
              aria-label="Search products"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" style={{ color: "var(--vkt-text-muted)" }}>
                <IconClose className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {/* category tabs */}
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categoryTabs.map((t) => {
              const active = category === t.key;
              const count = t.key === "All" ? products.length : categoryCount(products, t.key);
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => selectCategory(t.key)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold transition-transform duration-150 active:scale-95"
                  style={
                    active
                      ? { background: "var(--vkt-red)", color: "#fff", boxShadow: "0 4px 16px rgba(176,30,36,0.35)" }
                      : { color: "var(--vkt-text-muted)", border: "1px solid var(--vkt-line)" }
                  }
                >
                  {t.label}
                  <span className="text-[11px] tabular-nums" style={{ opacity: 0.7 }}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* subcategory chips */}
          {subs.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {["All", ...subs].map((s) => {
                const active = subcategory === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubcategory(s)}
                    className="rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors duration-150"
                    style={
                      active
                        ? { background: "var(--vkt-red-soft)", color: "var(--vkt-red-hot)" }
                        : { color: "var(--vkt-text-faint)", border: "1px solid var(--vkt-line)" }
                    }
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* comparison selection — visible thumbnails, lives in the sticky bar
              so it never fights the phone tab bar / chat button at the bottom */}
          <CompareStrip
            selected={compareProducts}
            onOpen={() => setCompareOpen(true)}
            onRemove={removeFromCompare}
            onClear={() => {
              setCompareIds([]);
              setCompareOpen(false);
            }}
          />
        </div>
      </div>

      {/* result count */}
      <div className="mx-auto mt-6 max-w-6xl">
        <p className="text-[13px]" style={{ color: "var(--vkt-text-faint)" }}>
          {results.length} {results.length === 1 ? "product" : "products"}
          {category !== "All" ? ` in ${category}` : ""}
          {query ? ` matching "${query}"` : ""}
        </p>
      </div>

      {/* grid */}
      {results.length > 0 ? (
        <div className="mx-auto mt-4 grid max-w-6xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {results.map((p, i) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={setOpenId}
              eager={i < 8}
              comparing={compareIds.includes(p.id)}
              onToggleCompare={() => toggleCompare(p.id)}
              compareDisabled={!compareIds.includes(p.id) && compareIds.length >= MAX_COMPARE}
            />
          ))}
        </div>
      ) : (
        <div className="mx-auto mt-10 max-w-md text-center">
          <div className="glass glass-glow mx-auto flex h-16 w-16 items-center justify-center rounded-2xl" style={{ color: "var(--vkt-red-hot)" }}>
            <IconSearch />
          </div>
          <h3 className="mt-5 text-lg font-semibold">No products found</h3>
          <p className="mt-2 text-[14px]" style={{ color: "var(--vkt-text-muted)" }}>
            Try a different search term or clear the filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              selectCategory("All");
            }}
            className="glass mt-5 inline-flex items-center rounded-full px-5 py-2.5 text-[13.5px] font-semibold"
            style={{ borderRadius: 999 }}
          >
            Reset filters
          </button>
        </div>
      )}

      {open ? (
        <ProductDetail product={open} products={products} onClose={() => setOpenId(null)} onOpen={setOpenId} />
      ) : null}

      {/* comparison: side-by-side overlay (selection UI is the CompareStrip in
          the sticky filter bar above) */}
      {compareOpen && compareProducts.length >= 2 ? (
        <CompareOverlay
          selected={compareProducts}
          onClose={() => setCompareOpen(false)}
          onRemove={removeFromCompare}
        />
      ) : null}
    </div>
  );
}
