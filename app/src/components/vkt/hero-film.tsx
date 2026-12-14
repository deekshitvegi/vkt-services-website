/* The home page's opening act: a photographic hero scrubbed by scroll.
 *
 * WHY PHOTOGRAPHS AND NOT 3D — worth recording, because three CG attempts were
 * rejected before this. Compositing a rendered product over a photographic
 * backdrop only convinces if the render matches the plate's depth of field,
 * grain, colour grade and contact shadows; short of that the product reads as
 * pasted on, which is exactly how it looked. The reference the user supplied is
 * a single captured scene — subject, moss and light all photographed together —
 * so the honest way to match it is to use whole photographs and let scroll move
 * the camera through them, not to fake a camera in WebGL.
 *
 * Mechanics: a tall scroll runway with a sticky viewport. Progress 0..1 drives
 * three stills that crossfade, each with its own slow ken-burns push, plus the
 * headline and the copy beats. Everything is transform/opacity only, written
 * straight to the DOM from a rAF loop, so it stays on the compositor.
 *
 * Assets: three stages x (wide + tall) x (dark + light). Roughly 1.8MB for full
 * device and theme coverage — versus ~100MB+ for a scrubbed frame sequence,
 * which is what a "video of the radio" would actually have cost.
 */
import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";

import { useContent } from "../../lib/site/use-content";

/* How tall the scroll runway is, as a multiple of the viewport. This is the one
 * knob that sets scrub SPEED: the film's full length is mapped across
 * (RUNWAY_VH - 100)vh of scrolling, so raising it slows the move down and keeps
 * the hero on screen further down the page. At 320 the ten-second film burned
 * through in a little over two screens of scroll, which read as frantic.
 *
 * 540 is not arbitrary: it is solved so the film finishes at ~40% of total page
 * scroll, which is where the user wanted the opening to hand over. Because the
 * rest of the page is a fixed pixel height while this runway is a multiple of
 * viewport height, that percentage drifts on very short or very tall windows —
 * it is a target, not a guarantee. */
const RUNWAY_VH = 540;

type Stage = {
  /** basename under /assets/hero/ — `-wide`/`-tall` and `-dark`/`-day` appended */
  slug: string;
  /** progress at which this stage is fully visible */
  at: number;
  /** ken-burns scale at the start and end of its window */
  zoom: [number, number];
  /** content-registry prefix; `.eyebrow`, `.title` and `.body` hang off it */
  key: string;
};

/* Copy now comes from the content store via `key`; the shipped wording lives in
 * lib/site/content-registry.ts so /fullyeditmode can show the original next to
 * any override. Only the words are editable - the scroll choreography, the
 * ken-burns zoom and the stage timing stay in code. */
const STAGES: Stage[] = [
  { slug: "shot-hero", at: 0, zoom: [1.06, 1.16], key: "home.stage1" },
  { slug: "shot-detail", at: 0.5, zoom: [1.18, 1.04], key: "home.stage2" },
  { slug: "shot-range", at: 1, zoom: [1.12, 1.02], key: "home.stage3" },
];

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* Four cuts exist: landscape and portrait, each in dark and daylight. Which one
 * plays is decided at runtime from the viewport's shape and the active theme —
 * a <video> src cannot be swapped by CSS, so this cannot live in the stylesheet
 * the way the still fallbacks do. A cut that fails to load simply never reports
 * a duration, the film never switches on, and the stills stay up. */
const FILMS = {
  "wide-dark": "/assets/hero/film-wide-dark.mp4",
  "wide-day": "/assets/hero/film-wide-day.mp4",
  "tall-dark": "/assets/hero/film-tall-dark.mp4",
  "tall-day": "/assets/hero/film-tall-day.mp4",
} as const;

type FilmKey = keyof typeof FILMS;

function pickFilm(): FilmKey {
  const shape = window.innerWidth >= window.innerHeight ? "wide" : "tall";
  const light = document.documentElement.classList.contains("theme-light");
  return `${shape}-${light ? "day" : "dark"}` as FilmKey;
}

/** `children` scroll OVER the pinned film instead of after it. They are anchored
 *  to the BOTTOM of the runway, so the film keeps scrubbing the whole time they
 *  pass and finishes exactly as the last one clears. Anchoring to the bottom
 *  rather than a fixed offset means the handover stays correct if the content
 *  grows or the viewport changes. */
/* One stage's words. Split out because hooks cannot be called inside .map(),
 * and each stage needs three independent useContent lookups. */
function StageCopy({ contentKey }: { contentKey: string }) {
  const eyebrow = useContent(`${contentKey}.eyebrow`);
  const title = useContent(`${contentKey}.title`);
  const body = useContent(`${contentKey}.body`);
  return (
    <>
      <p className="hero-film-kicker font-mono text-[11px] tracking-[0.3em]">{eyebrow}</p>
      <p className="mt-3 text-[26px] font-semibold leading-tight sm:text-[32px]">{title}</p>
      <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
        {body}
      </p>
    </>
  );
}

export type HeroFilmProps = {
  children?: React.ReactNode;
  /** Per-shape/theme overrides; anything absent falls back to the shipped cut. */
  films?: { wideDark?: string; wideDay?: string; tallDark?: string; tallDay?: string };
  /** Copy position as a percentage of the frame. Defaults reproduce the
   *  original bottom-left placement, so a block with no values looks unchanged. */
  copyX?: number;
  copyY?: number;
  copyAlign?: "left" | "center" | "right";
};

export function HeroFilm({ children, films, copyX, copyY, copyAlign }: HeroFilmProps) {
  const positioned = typeof copyX === "number" && typeof copyY === "number";
  const wordmark = useContent("home.wordmark");
  const ctaPrimary = useContent("home.cta.primary");
  const ctaSecondary = useContent("home.cta.secondary");
  const trackRef = useRef<HTMLDivElement>(null);
  const copyBarRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const copyRefs = useRef<(HTMLDivElement | null)[]>([]);
  const headRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let raf = 0;

    // Load the cut that matches the current shape and theme, and re-point the
    // element whenever either changes. Swapping src resets currentTime, so the
    // scrub is re-applied from `wantTime` as soon as the new file reports its
    // duration — otherwise rotating the phone or flipping the theme would drop
    // the film back to frame one mid-scroll.
    let loadedKey: FilmKey | null = null;
    const syncSource = () => {
      const v = videoRef.current;
      if (!v) return;
      const key = pickFilm();
      if (key === loadedKey) return;
      loadedKey = key;
      // Overrides win; anything not overridden uses the shipped cut.
      const custom = films?.[
        key === "wide-dark" ? "wideDark" : key === "wide-day" ? "wideDay" : key === "tall-dark" ? "tallDark" : "tallDay"
      ];
      v.src = custom || FILMS[key];
      v.load();
    };

    // Is the film the active visual right now? Only once the chosen file has
    // enough of itself to seek into — a missing cut never reports a duration,
    // so the stills simply stay up. Recomputed on resize and theme change
    // rather than per frame.
    let filmOn = false;
    const syncFilm = () => {
      const v = videoRef.current;
      filmOn = !reduced && !!v && Number.isFinite(v.duration) && v.duration > 0;
      stickyRef.current?.classList.toggle("hero-film--film-on", filmOn);
    };

    // Scrubbing is not "assign currentTime every frame". An assignment made
    // while the element is already seeking is dropped on the floor, so a fast
    // scroll lands on whichever request happened to arrive between seeks and
    // the film freezes. Instead we keep the wanted time and hand it over only
    // when the decoder is idle, re-pumping as each seek completes.
    let wantTime = -1;
    const pump = () => {
      const v = videoRef.current;
      if (!filmOn || !v || wantTime < 0 || v.seeking) return;
      if (Math.abs(v.currentTime - wantTime) < 0.02) return;
      v.currentTime = wantTime;
    };

    const paint = (p: number) => {
      const v = videoRef.current;
      if (filmOn && v) {
        // Hold a hair short of the end: seeking to exactly duration can land
        // past the last keyframe and blank the element on some decoders.
        wantTime = Math.min(p, 0.999) * v.duration;
        pump();
      }

      // stage crossfade: each stage owns a window centred on its `at`
      const span = 1 / (STAGES.length - 1);
      STAGES.forEach((s, i) => {
        const layer = layerRefs.current[i];
        const copy = copyRefs.current[i];
        // distance from this stage's centre, normalised to its window
        const d = Math.abs(p - s.at) / span;
        const vis = clamp01(1 - d);
        // local 0..1 through this stage, for the ken-burns push
        const local = clamp01((p - (s.at - span)) / (span * 2));
        if (layer) {
          layer.style.opacity = String(reduced ? (i === 0 ? 1 : 0) : vis);
          layer.style.transform = `scale(${reduced ? s.zoom[0] : lerp(s.zoom[0], s.zoom[1], local)})`;
        }
        if (copy) {
          // copy holds fully legible across the middle of its window, then goes
          const c = clamp01((vis - 0.35) / 0.4);
          copy.style.opacity = String(reduced ? (i === 0 ? 1 : 0) : c);
          copy.style.transform = `translateY(${(1 - c) * 14}px)`;
          copy.style.pointerEvents = c > 0.6 ? "auto" : "none";
        }
      });

      // headline drifts up and fades as the first stage hands over
      if (headRef.current) {
        const h = clamp01(p / 0.42);
        headRef.current.style.transform = `translateY(${-h * 90}px) scale(${1 - h * 0.06})`;
        headRef.current.style.opacity = String(1 - clamp01((p - 0.24) / 0.24));
      }
    };

    const read = () => {
      const r = track.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      paint(span > 0 ? clamp01(-r.top / span) : 0);
    };

    // Sample on a continuous rAF, NOT off scroll events. The page runs a
    // smooth-scroll layer, and once its animation settles it stops emitting
    // scroll events — so an event-driven loop stops painting while the final
    // position is still a second of film away, and the scrub visibly lags
    // behind the wheel.
    //
    // This deliberately runs unconditionally rather than being gated by an
    // IntersectionObserver on the track. That gating was tried and silently
    // never started the loop, leaving the film frozen on frame one; the work
    // per frame is a getBoundingClientRect plus a few style writes, and read()
    // early-outs once the hero is scrolled past, so the gate was not paying
    // for the failure mode it introduced.
    let running = false;
    const tick = () => {
      read();
      if (running) raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const onResync = () => {
      syncSource();
      syncFilm();
      read();
    };

    const video = videoRef.current;
    video?.addEventListener("loadedmetadata", onResync);
    video?.addEventListener("seeked", pump);
    // The theme toggle swaps a class on <html>; watch for it so switching to
    // light hands the hero back to the stills without a reload.
    const themeWatch = new MutationObserver(onResync);
    themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

    syncSource();
    syncFilm();
    read();
    start();
    // Belt and braces alongside the rAF loop. rAF does not fire at all while
    // the page is not compositing (backgrounded tab, hidden preview pane), and
    // scroll events do — so this keeps the film in step in states where the
    // loop is parked, without which the hero silently freezes on frame one.
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", onResync);
    return () => {
      stop();
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", onResync);
      themeWatch.disconnect();
      video?.removeEventListener("loadedmetadata", onResync);
      video?.removeEventListener("seeked", pump);
    };
  }, [films]);

  return (
    <section ref={trackRef} className="relative" style={{ height: `${RUNWAY_VH}vh` }}>
      <div
        ref={stickyRef}
        className="sticky top-0 h-[100svh] w-full overflow-hidden"
        style={{ background: "var(--hero-fade)" }}
      >
        {/* The film, scrubbed by scroll. Muted + playsInline so mobile browsers
            allow it at all; it is never played, only seeked. */}
        {/* No src here on purpose: which cut to load depends on the viewport
            shape and the theme, both of which are client facts, and rendering a
            default would make every visitor fetch a file they may not use. The
            effect points it at the right cut on mount. No poster either — the
            stills underneath already serve that role and follow the theme
            through CSS. */}
        <video
          ref={videoRef}
          className="hero-film-video"
          preload="auto"
          muted
          playsInline
          disablePictureInPicture
          aria-hidden="true"
        />

        {/* --- the three stills: the fallback everywhere the film is not cut --- */}
        {STAGES.map((s, i) => (
          <div
            key={s.slug}
            ref={(el) => {
              layerRefs.current[i] = el;
            }}
            className={`hero-shot hero-shot--${s.slug}`}
            style={{ opacity: i === 0 ? 1 : 0, zIndex: STAGES.length - i }}
            aria-hidden="true"
          />
        ))}

        {/* legibility veil over the photography */}
        <div className="hero-film-veil absolute inset-0 z-[5]" aria-hidden="true" />

        {/* When a position is set the copy is absolutely placed at that point;
            with none set it keeps the original flex layout, so existing pages
            and the hand-built home are pixel-identical. */}
        <div
          className={
            positioned
              ? "absolute inset-0 z-10 px-6 sm:px-10"
              : "relative z-10 flex h-full flex-col justify-between px-6 pt-28 pb-24 sm:px-10 sm:pt-32"
          }
        >
          <h1
            ref={headRef}
            className="hero-wordmark pointer-events-none select-none text-center"
            style={{ willChange: "transform, opacity" }}
          >
            {wordmark}
          </h1>

          <div
            ref={copyBarRef}
            className={
              positioned
                ? "hero-film-copy absolute max-w-[min(92vw,34rem)]"
                : "hero-film-copy flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between"
            }
            style={{
              willChange: "opacity",
              ...(positioned
                ? {
                    left: `${copyX}%`,
                    top: `${copyY}%`,
                    transform: `translate(${copyAlign === "center" ? "-50%" : copyAlign === "right" ? "-100%" : "0"}, -50%)`,
                    textAlign: copyAlign ?? "left",
                  }
                : null),
            }}
          >
            <div className="max-w-[19rem] sm:max-w-sm lg:max-w-md">
              <div className="grid min-h-[9rem] sm:min-h-[10rem]">
                {STAGES.map((s, i) => (
                  <div
                    key={s.slug}
                    ref={(el) => {
                      copyRefs.current[i] = el;
                    }}
                    className="col-start-1 row-start-1"
                    style={{ opacity: i === 0 ? 1 : 0, willChange: "transform, opacity" }}
                  >
                    <StageCopy contentKey={s.key} />
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-semibold text-white no-halo transition-transform duration-200 hover:scale-[1.04] active:scale-95"
                  style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
                >
                  {ctaPrimary}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
                <Link
                  to="/contact"
                  className="glass inline-flex items-center rounded-full px-6 py-3 text-[14px] font-semibold transition-transform duration-200 active:scale-95"
                  style={{ borderRadius: 999 }}
                >
                  {ctaSecondary}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overlay slot, currently unused. Passing sections in here floats them
          over the pinned film instead of after it; that was tried and pulled
          back out, because the hero's own stage copy and the incoming sections
          both live in the lower half of the frame and collided badly. Reviving
          it needs the hero copy to hard-clear first, not just fade. */}
      {children ? (
        <div className="absolute inset-x-0 bottom-0 z-20 pt-[140vh]">{children}</div>
      ) : null}
    </section>
  );
}
