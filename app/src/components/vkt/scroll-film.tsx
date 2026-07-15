/* Scroll-scrubbed film: a cinematic clip extracted to JPEG frames, drawn on a
 * <canvas>, scrubbed forward/backward by scroll position while the section is
 * pinned (CSS sticky). Caption cards crossfade at defined progress windows.
 * Reduced-motion / no-JS: shows the poster frame with static captions. */
import { useEffect, useRef, useState } from "react";

const FRAME_COUNT = 61; // MUST match the number of files in /assets/film/ and /assets/film-day/
const framePath = (theme: "dark" | "light", i: number) =>
  `/assets/${theme === "light" ? "film-day" : "film"}/f_${String(i + 1).padStart(4, "0")}.jpg`;

function currentTheme(): "dark" | "light" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.classList.contains("theme-light")
    ? "light"
    : "dark";
}

type Caption = {
  /** progress window [from, to] in 0..1 */
  from: number;
  to: number;
  kicker: string;
  title: string;
  body: string;
};

const CAPTIONS: Caption[] = [
  {
    from: 0.02,
    to: 0.3,
    kicker: "THE NETWORK",
    title: "Signal is infrastructure",
    body: "Every site, fleet and facility runs on one invisible layer: reliable radio coverage.",
  },
  {
    from: 0.36,
    to: 0.62,
    kicker: "THE CRAFT",
    title: "Engineered, not assembled",
    body: "Coverage surveys, RF planning, antennas, repeaters, trunking. We design the whole chain.",
  },
  {
    from: 0.68,
    to: 0.96,
    kicker: "THE PROMISE",
    title: "Always on the air",
    body: "Eighteen years of mission-critical installs across India, maintained for life.",
  },
];

export function ScrollFilm() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  /* track theme class changes on <html> so the film swaps day/night */
  useEffect(() => {
    setTheme(currentTheme());
    const obs = new MutationObserver(() => setTheme(currentTheme()));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const isReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setReduced(isReduced);
    if (isReduced) return;

    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const images: Array<HTMLImageElement | null> = new Array(FRAME_COUNT).fill(
      null,
    );
    let loaded = 0;
    let currentFrame = -1;
    let raf = 0;

    const draw = (index: number) => {
      const img = images[index];
      if (!img || !img.complete || img.naturalWidth === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth * dpr;
      const ch = canvas.clientHeight * dpr;
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      // cover-fit
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      currentFrame = index;
    };

    const update = () => {
      raf = 0;
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height - vh;
      const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      setProgress(p);
      const idx = Math.min(FRAME_COUNT - 1, Math.floor(p * (FRAME_COUNT - 1)));
      if (idx !== currentFrame) draw(idx);
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // progressive load: poster first, then all frames (for the active theme)
    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image();
      img.src = framePath(theme, i);
      img.onload = () => {
        if (disposed) return;
        loaded++;
        if (i === 0) {
          currentFrame = -1;
          draw(0);
          setReady(true);
        }
        if (loaded === FRAME_COUNT) {
          currentFrame = -1;
          update();
        }
      };
      images[i] = img;
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
    return () => {
      disposed = true;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [theme]);

  /* Reduced motion: poster + static captions, no pinning */
  if (reduced) {
    return (
      <div className="mx-auto max-w-6xl px-6">
        <div className="glass glass-glow overflow-hidden">
          <img
            src={framePath(theme, 0)}
            alt="Telecommunications tower with red signal rings"
            className="w-full object-cover"
          />
        </div>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {CAPTIONS.map((c) => (
            <div key={c.kicker} className="glass p-6">
              <p
                className="font-mono text-[11px] tracking-[0.3em]"
                style={{ color: "var(--vkt-red-hot)" }}
              >
                {c.kicker}
              </p>
              <h3 className="mt-2 text-xl font-semibold">{c.title}</h3>
              <p
                className="mt-2 text-[14px] leading-relaxed"
                style={{ color: "var(--vkt-text-muted)" }}
              >
                {c.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    /* 320vh runway: 100vh visible + 220vh of scrub distance */
    <div ref={wrapRef} className="relative" style={{ height: "320vh" }}>
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* film canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          aria-label="Cinematic film of a radio tower, scrubbed by scrolling"
          role="img"
        />
        {!ready && (
          <div className="shimmer absolute inset-0" aria-hidden="true" />
        )}

        {/* theme-aware edge fades so the pinned film blends into the page */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[34svh]"
          style={{
            background:
              "linear-gradient(to bottom, var(--hero-fade) 0%, color-mix(in srgb, var(--hero-fade) 65%, transparent) 35%, transparent 100%)",
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[26svh]"
          style={{
            background:
              "linear-gradient(to top, var(--hero-fade) 0%, color-mix(in srgb, var(--hero-fade) 65%, transparent) 35%, transparent 100%)",
          }}
          aria-hidden="true"
        />

        {/* caption cards crossfading with progress */}
        {CAPTIONS.map((c) => {
          const mid = (c.from + c.to) / 2;
          const half = (c.to - c.from) / 2;
          const d = Math.abs(progress - mid);
          const vis = Math.max(0, Math.min(1, (half - d) / (half * 0.45)));
          return (
            <div
              key={c.kicker}
              className="absolute inset-x-0 bottom-[12svh] flex justify-center px-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:justify-start md:pl-[8vw]"
              style={{
                opacity: vis,
                transform: `translateY(${(1 - vis) * 18}px)`,
                pointerEvents: "none",
                willChange: "opacity, transform",
              }}
              aria-hidden={vis < 0.5}
            >
              <div className="glass glass-strong max-w-sm p-7">
                <p
                  className="font-mono text-[11px] tracking-[0.3em]"
                  style={{ color: "var(--vkt-red-hot)" }}
                >
                  {c.kicker}
                </p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                  {c.title}
                </h3>
                <p
                  className="mt-3 text-[14.5px] leading-relaxed"
                  style={{ color: "var(--vkt-text-muted)" }}
                >
                  {c.body}
                </p>
              </div>
            </div>
          );
        })}

        {/* film progress tick */}
        <div
          className="absolute bottom-6 left-1/2 h-[3px] w-40 -translate-x-1/2 overflow-hidden rounded-full"
          style={{ background: "var(--vkt-line)" }}
          aria-hidden="true"
        >
          <div
            className="h-full origin-left rounded-full"
            style={{
              background:
                "linear-gradient(90deg, var(--vkt-red), var(--vkt-red-hot))",
              transform: `scaleX(${progress})`,
              willChange: "transform",
            }}
          />
        </div>
      </div>
    </div>
  );
}






