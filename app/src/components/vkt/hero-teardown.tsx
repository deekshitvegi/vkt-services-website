/* The home page's opening 35%: one pinned section in which a handset turns,
 * comes apart, and names its own parts as you scroll.
 *
 * Structure: a tall scroll track (the "runway") with a sticky viewport inside
 * it. Scroll position through the runway becomes a single 0..1 progress value,
 * written to a ref and read by the 3D loop — no React re-render per frame.
 *
 * Copy beats are timed to the teardown: the wordmark holds while it's whole,
 * the pitch lands as it opens, the invitation arrives once it's fully apart.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { RadioTeardown } from "./radio-teardown";

/** Runway height. 300vh gives the teardown room to read without dragging. */
const RUNWAY_VH = 320;

type Beat = { from: number; to: number; kicker: string; title: string; body: string };

const BEATS: Beat[] = [
  {
    from: 0,
    to: 0.3,
    kicker: "SINCE 2008 · SECUNDERABAD",
    title: "Built to be trusted",
    body: "Mission-critical radio for teams whose work does not pause when the network does.",
  },
  {
    from: 0.3,
    to: 0.66,
    kicker: "WHAT'S INSIDE",
    title: "Every part earns its place",
    body: "Sealed chassis, oversized PTT, a battery that lasts the shift. Nothing decorative.",
  },
  {
    from: 0.66,
    to: 1.01,
    kicker: "END TO END",
    title: "We design the whole chain",
    body: "Survey, RF planning, supply, installation and the support that keeps it running.",
  },
];

export function HeroTeardown() {
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const [beat, setBeat] = useState(0);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let raf = 0;
    const read = () => {
      raf = 0;
      const r = track.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      progressRef.current = p;
      setPct(Math.round(p * 100));
      const i = BEATS.findIndex((b) => p >= b.from && p < b.to);
      if (i >= 0) setBeat(i);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={trackRef} className="relative" style={{ height: `${RUNWAY_VH}vh` }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* backdrop: deep forest floor. Kept in CSS so it paints instantly and
            still reads if WebGL is unavailable. */}
        <div className="absolute inset-0 teardown-sky" aria-hidden="true" />

        {/* the handset itself */}
        <RadioTeardown progressRef={progressRef} />

        {/* vignette + floor haze, above the canvas, below the type */}
        <div className="absolute inset-0 teardown-veil" aria-hidden="true" />

        {/* ---------------- type ---------------- */}
        <div className="relative z-10 flex h-full flex-col justify-between px-6 py-24 sm:px-10">
          {/* wordmark: sits behind/around the handset like the reference */}
          <h1
            className="pointer-events-none select-none text-center font-semibold leading-[0.86] tracking-[-0.03em]"
            style={{
              fontSize: "clamp(2.9rem, 13vw, 11rem)",
              color: "var(--vkt-text)",
              textShadow: "0 6px 40px rgba(0,0,0,0.55)",
            }}
          >
            UNBROKEN
          </h1>

          <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
            {/* beat copy — the three beats are stacked in a fixed-height grid
                cell so they crossfade in place. Absolutely positioning the
                inactive ones instead made them collapse the parent and print
                on top of the buttons. */}
            {/* capped narrow so the copy never runs under the handset, which
                stands in the centre of the frame */}
            <div className="max-w-[19rem] sm:max-w-sm lg:max-w-md">
              <div className="grid min-h-[8.5rem] sm:min-h-[9.5rem]">
                {BEATS.map((b, i) => (
                  <div
                    key={b.kicker}
                    className="col-start-1 row-start-1 transition-all duration-500"
                    style={{
                      opacity: beat === i ? 1 : 0,
                      transform: beat === i ? "translateY(0)" : "translateY(10px)",
                      pointerEvents: beat === i ? "auto" : "none",
                    }}
                    aria-hidden={beat !== i}
                  >
                    <p
                      className="font-mono text-[11px] tracking-[0.3em]"
                      style={{ color: "var(--vkt-red-hot)" }}
                    >
                      {b.kicker}
                    </p>
                    <p className="mt-3 text-[26px] font-semibold leading-tight sm:text-[32px]">
                      {b.title}
                    </p>
                    <p
                      className="mt-2 text-[14.5px] leading-relaxed"
                      style={{ color: "var(--vkt-text-muted)" }}
                    >
                      {b.body}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-semibold text-white no-halo transition-transform duration-200 hover:scale-[1.04] active:scale-95"
                  style={{ background: "var(--vkt-red)", boxShadow: "0 6px 26px rgba(176,30,36,0.4)" }}
                >
                  Explore the catalog
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
                <Link
                  to="/contact"
                  className="glass inline-flex items-center rounded-full px-6 py-3 text-[14px] font-semibold transition-transform duration-200 active:scale-95"
                  style={{ borderRadius: 999 }}
                >
                  Talk to us
                </Link>
              </div>
            </div>

            {/* teardown progress rail */}
            <div className="hidden items-center gap-3 sm:flex">
              <span
                className="font-mono text-[10.5px] tracking-[0.28em]"
                style={{ color: "var(--vkt-text-faint)" }}
              >
                TEARDOWN
              </span>
              <div
                className="h-[3px] w-40 overflow-hidden rounded-full"
                style={{ background: "var(--vkt-line)" }}
              >
                <div
                  className="h-full origin-left rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: "linear-gradient(90deg, var(--vkt-red), var(--vkt-red-hot))",
                    boxShadow: "0 0 10px rgba(224,58,65,0.55)",
                  }}
                />
              </div>
              <span
                className="font-mono text-[10.5px] tabular-nums"
                style={{ color: "var(--vkt-text-faint)" }}
              >
                {String(pct).padStart(2, "0")}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
