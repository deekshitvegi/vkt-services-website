/* Apple-style gliding tab selection.
 *
 * The active pill is a single element that TRANSLATES between tabs rather than
 * a tint that pops on/off, and you can grab it and drag across the tabs — the
 * selection follows your finger/cursor and commits on release, the way iOS
 * segmented controls behave.
 *
 * Notes:
 * - transform/width only (no layout thrash), so it stays 60fps.
 * - A plain tap/click is untouched: dragging only engages past a 6px threshold,
 *   so the underlying <Link> still handles normal navigation.
 * - prefers-reduced-motion: the pill jumps instead of gliding.
 * - SSR-safe: the pill only renders once it has been measured on the client, so
 *   there is no flash of a mispositioned pill.
 */
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { LiquidLensFilter } from "./liquid-lens";

export type GlideTab = {
  label: string;
  to: string;
  /** match only the exact path (used for "/" so it doesn't match everything) */
  exact?: boolean;
  icon?: ReactNode;
};

const isBrowser = typeof window !== "undefined";
const useIsoLayoutEffect = isBrowser ? useLayoutEffect : useEffect;

const DRAG_THRESHOLD = 6;

/* Waterdrop physics, matched frame-by-frame against the iOS reference:
 * while TRAVELLING the pill CONTRACTS toward a circle (a free drop is round),
 * then EXPANDS back into the tab-width capsule as it lands, with the width
 * spring's natural overshoot giving the landing bulge. Edges stay crisp the
 * whole time — no scaleX/scaleY (scaling smears radii, shadows and tint into
 * the soft red streak the user rejected).
 *  - the pill CENTER runs on one spring (weight, overshoot, settle)
 *  - the WIDTH runs on a snappier spring toward a dynamic target:
 *    tab width when parked -> its own height (a circle) at full flight */
const STIFFNESS_X = 0.14;
const DAMPING_X = 0.75;
const STIFFNESS_W = 0.2;
const DAMPING_W = 0.78; // slightly underdamped: one soft bulge on landing, like the reference
const SHRINK_RANGE = 140; // px of remaining travel at which it's fully a droplet
const REST = 0.1; // px/frame below which the loop parks

function prefersReducedMotion() {
  return isBrowser && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function GlidingTabs({
  tabs,
  className = "",
  tabClassName = "",
  indicatorClassName = "",
  indicatorStyle,
  activeColor = "var(--vkt-red-hot)",
  idleColor = "var(--vkt-text-faint)",
  renderTab,
}: {
  tabs: readonly GlideTab[];
  className?: string;
  tabClassName?: string;
  indicatorClassName?: string;
  indicatorStyle?: CSSProperties;
  activeColor?: string;
  idleColor?: string;
  renderTab: (tab: GlideTab, active: boolean) => ReactNode;
}) {
  const router = useRouter();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const matchIndex = tabs.findIndex((t) =>
    t.exact ? pathname === t.to : pathname === t.to || pathname.startsWith(t.to + "/"),
  );

  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [visible, setVisible] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  /* The lens: the pill carries a backdrop-filter with a capsule-shaped
   * displacement map, so whatever sits behind it (the label) is refracted
   * through it. Dimensions are the TARGET tab's, so the map is rebuilt only
   * when you change tab, never mid-animation. */
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `vkt-lens-${rawId}`;
  const [pillDims, setPillDims] = useState({ w: 0, h: 0 });

  const shown = preview ?? matchIndex;

  /* ------------------- spring: the liquid part ------------------------- */
  // Live physics state. Kept in refs so the rAF loop never re-renders React.
  // cx = pill CENTER (the drop's mass), w = current width.
  const cur = useRef({ cx: 0, w: 0, vcx: 0, vw: 0 });
  const target = useRef({ cx: 0, w: 0 });
  const heightRef = useRef(36);
  const feImgRef = useRef<SVGFEImageElement | null>(null);
  const raf = useRef(0);
  const primed = useRef(false);

  const paint = useCallback(() => {
    const el = pillRef.current;
    if (!el) return;
    const s = cur.current;
    el.style.width = `${s.w}px`;
    el.style.transform = `translate3d(${s.cx - s.w / 2}px,0,0)`;
    // The refraction map rides the shape: stretch the capsule map to the
    // pill's live width (attribute poke, no canvas regen).
    let img = feImgRef.current;
    if (!img || !img.isConnected) {
      img = document.querySelector(`#${filterId} feImage`);
      feImgRef.current = img;
    }
    img?.setAttribute("width", String(Math.max(2, s.w)));
  }, [filterId]);

  const tick = useCallback(() => {
    const s = cur.current;
    const t = target.current;
    // Mid-flight the drop contracts toward a circle; near the target it
    // re-spreads to the tab. The width spring overshoots on landing = bulge.
    const dist = Math.abs(t.cx - s.cx);
    const shrink = Math.min(1, dist / SHRINK_RANGE);
    const wTarget = t.w + (heightRef.current - t.w) * shrink;

    s.vcx = (s.vcx + (t.cx - s.cx) * STIFFNESS_X) * DAMPING_X;
    s.vw = (s.vw + (wTarget - s.w) * STIFFNESS_W) * DAMPING_W;
    s.cx += s.vcx;
    s.w += s.vw;
    paint();
    const settled =
      Math.abs(t.cx - s.cx) < REST &&
      Math.abs(s.vcx) < REST &&
      Math.abs(t.w - s.w) < REST &&
      Math.abs(s.vw) < REST;
    if (settled) {
      s.cx = t.cx;
      s.w = t.w;
      s.vcx = 0;
      s.vw = 0;
      paint();
      raf.current = 0;
      return;
    }
    raf.current = requestAnimationFrame(tick);
  }, [paint]);

  const measure = useCallback(() => {
    const list = listRef.current;
    const el = shown >= 0 ? itemRefs.current[shown] : null;
    if (!list || !el) {
      setVisible(false);
      return;
    }
    const l = list.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    target.current = { cx: e.left - l.left + e.width / 2, w: e.width };
    heightRef.current = e.height;
    setVisible(true);
    setPillDims((d) =>
      Math.round(d.w) === Math.round(e.width) && Math.round(d.h) === Math.round(e.height)
        ? d
        : { w: e.width, h: e.height },
    );

    // First paint (or reduced motion): snap, don't fling in from 0.
    if (!primed.current || prefersReducedMotion()) {
      primed.current = true;
      cur.current = { ...target.current, vcx: 0, vw: 0 };
      paint();
      return;
    }
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  }, [shown, paint, tick]);

  useIsoLayoutEffect(() => {
    measure();
  }, [measure, pathname, tabs.length]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // Keep the pill glued to its tab through resizes / font loads.
  useEffect(() => {
    if (!isBrowser) return;
    const ro = new ResizeObserver(() => measure());
    if (listRef.current) ro.observe(listRef.current);
    itemRefs.current.forEach((el) => el && ro.observe(el));
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  /* ------------------------------- drag -------------------------------- */

  const startX = useRef(0);
  const engaged = useRef(false);

  const nearestIndex = useCallback(
    (clientX: number) => {
      let best = matchIndex;
      let bestDist = Infinity;
      itemRefs.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const d = Math.abs(clientX - (r.left + r.width / 2));
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    },
    [matchIndex],
  );

  function onPointerDown(e: React.PointerEvent) {
    startX.current = e.clientX;
    engaged.current = false;
  }

  function onPointerMove(e: React.PointerEvent) {
    // mouse: only while the button is held
    if (e.pointerType === "mouse" && e.buttons !== 1) return;
    if (!engaged.current) {
      if (Math.abs(e.clientX - startX.current) < DRAG_THRESHOLD) return; // let taps through
      engaged.current = true;
      setDragging(true);
      try {
        listRef.current?.setPointerCapture(e.pointerId);
      } catch {
        /* capture is best-effort */
      }
    }
    setPreview(nearestIndex(e.clientX));
  }

  function commit(e: React.PointerEvent) {
    if (!engaged.current) {
      setPreview(null);
      return;
    }
    const i = nearestIndex(e.clientX);
    engaged.current = false;
    setDragging(false);
    setPreview(null);
    try {
      listRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (i >= 0 && i !== matchIndex) router.navigate({ to: tabs[i].to });
  }

  return (
    <div
      ref={listRef}
      className="relative"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={commit}
      onPointerCancel={commit}
      style={{ touchAction: "pan-y" }}
    >
      <LiquidLensFilter id={filterId} pillW={pillDims.w} pillH={pillDims.h} />

      {/* The pill — position/width/stretch driven every frame by the spring, NOT
          a CSS transition (a transition can't stretch by velocity). It paints
          ABOVE the label (z-20 vs the links' z-10) and its backdrop-filter
          refracts the crisp label through the capsule lens map. No blur in the
          chain — displacing an already-blurred backdrop shows nothing. */}
      <div
        ref={pillRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 z-20 h-full ${indicatorClassName}`}
        style={{
          willChange: "transform, width",
          visibility: visible ? "visible" : "hidden",
          ...(visible && pillDims.w > 1
            ? {
                backdropFilter: `url(#${filterId}) saturate(1.15) brightness(1.04)`,
                WebkitBackdropFilter: `url(#${filterId}) saturate(1.15) brightness(1.04)`,
              }
            : null),
          ...indicatorStyle,
        }}
      />

      {/* The row. Unfiltered — the pill's backdrop-filter does the refraction. */}
      <div className={className}>
        {tabs.map((t, i) => {
          const active = i === shown;
          return (
            <Link
              key={t.to}
              to={t.to}
              ref={(el: HTMLAnchorElement | null) => {
                itemRefs.current[i] = el;
              }}
              draggable={false}
              className={`relative z-10 ${tabClassName}`}
              style={{ color: active ? activeColor : idleColor }}
            >
              {renderTab(t, active)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
