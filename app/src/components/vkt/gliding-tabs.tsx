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

/* Spring + squash-and-stretch, so the pill reads like a waterdrop sliding on
 * glass rather than a box on a fixed easing curve:
 *  - STIFFNESS/DAMPING give it weight — it overshoots slightly and settles.
 *  - While travelling fast it ELONGATES along the direction of travel (surface
 *    tension) and thins vertically to conserve volume, then relaxes round again.
 * A CSS transition can't do this: the stretch has to come from live velocity. */
const STIFFNESS = 0.16;
const DAMPING = 0.74;
const STRETCH_PER_PX = 0.018; // velocity -> elongation
const MAX_STRETCH = 0.3;
const VOLUME = 0.55; // how much of the stretch is paid back vertically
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

  /* The lens: the row is refracted through a capsule-shaped displacement map
   * parked at the pill. offsetRef slides that capsule every frame. Dimensions
   * are the TARGET tab's, so the map is rebuilt only when you change tab, never
   * mid-animation. */
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `vkt-lens-${rawId}`;
  const offsetRef = useRef<SVGFEOffsetElement | null>(null);
  const [pillDims, setPillDims] = useState({ w: 0, h: 0 });

  const shown = preview ?? matchIndex;

  /* ------------------- spring: the liquid part ------------------------- */
  // Live physics state. Kept in refs so the rAF loop never re-renders React.
  const cur = useRef({ x: 0, w: 0, vx: 0, vw: 0 });
  const target = useRef({ x: 0, w: 0 });
  const raf = useRef(0);
  const primed = useRef(false);

  const paint = useCallback(() => {
    const el = pillRef.current;
    if (!el) return;
    const s = cur.current;
    // Elongate along travel, thin vertically to conserve volume — a drop
    // being dragged across glass. Both relax to 1 as it settles.
    const stretch = Math.min(Math.abs(s.vx) * STRETCH_PER_PX, MAX_STRETCH);
    const sx = 1 + stretch;
    const sy = 1 - stretch * VOLUME;
    el.style.width = `${s.w}px`;
    el.style.transform = `translate3d(${s.x}px,0,0) scaleX(${sx}) scaleY(${sy})`;
    // Slide the refraction capsule with the pill (attribute poke — no re-render).
    offsetRef.current?.setAttribute("dx", String(Math.round(s.x)));
  }, []);

  const tick = useCallback(() => {
    const s = cur.current;
    const t = target.current;
    s.vx = (s.vx + (t.x - s.x) * STIFFNESS) * DAMPING;
    s.vw = (s.vw + (t.w - s.w) * STIFFNESS) * DAMPING;
    s.x += s.vx;
    s.w += s.vw;
    paint();
    const settled =
      Math.abs(t.x - s.x) < REST &&
      Math.abs(s.vx) < REST &&
      Math.abs(t.w - s.w) < REST &&
      Math.abs(s.vw) < REST;
    if (settled) {
      s.x = t.x;
      s.w = t.w;
      s.vx = 0;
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
    target.current = { x: e.left - l.left, w: e.width };
    setVisible(true);
    setPillDims((d) =>
      Math.round(d.w) === Math.round(e.width) && Math.round(d.h) === Math.round(e.height)
        ? d
        : { w: e.width, h: e.height },
    );

    // First paint (or reduced motion): snap, don't fling in from 0.
    if (!primed.current || prefersReducedMotion()) {
      primed.current = true;
      cur.current = { ...target.current, vx: 0, vw: 0 };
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
      <LiquidLensFilter
        id={filterId}
        pillW={pillDims.w}
        pillH={pillDims.h}
        offsetRef={offsetRef}
      />

      {/* The pill — position/width/stretch driven every frame by the spring, NOT
          a CSS transition (a transition can't stretch by velocity). It sits
          BEHIND the row, so the label reads through it like real glass. */}
      <div
        ref={pillRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 h-full ${indicatorClassName}`}
        style={{
          willChange: "transform, width",
          visibility: visible ? "visible" : "hidden",
          ...indicatorStyle,
        }}
      />

      {/* The row, refracted. The filter's map is neutral everywhere except the
          capsule at the pill, so only what the rim crosses actually bends —
          which is exactly where a lens has curvature. */}
      <div
        className={className}
        style={visible && pillDims.w > 1 ? { filter: `url(#${filterId})` } : undefined}
      >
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
