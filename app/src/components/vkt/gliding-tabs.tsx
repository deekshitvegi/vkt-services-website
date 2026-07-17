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
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type GlideTab = {
  label: string;
  to: string;
  /** match only the exact path (used for "/" so it doesn't match everything) */
  exact?: boolean;
  icon?: ReactNode;
};

const isBrowser = typeof window !== "undefined";
const useIsoLayoutEffect = isBrowser ? useLayoutEffect : useEffect;

/** iOS-ish glide: quick to leave, soft to settle. */
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const DRAG_THRESHOLD = 6;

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
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const shown = preview ?? matchIndex;

  const measure = useCallback(() => {
    const list = listRef.current;
    const el = shown >= 0 ? itemRefs.current[shown] : null;
    if (!list || !el) {
      setBox(null);
      return;
    }
    const l = list.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    setBox({ x: e.left - l.left, w: e.width });
  }, [shown]);

  useIsoLayoutEffect(() => {
    measure();
  }, [measure, pathname, tabs.length]);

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

  const reduced = prefersReducedMotion();
  const transition = reduced
    ? "none"
    : dragging
      ? `transform 120ms linear, width 120ms linear`
      : `transform 420ms ${EASE}, width 420ms ${EASE}`;

  return (
    <div
      ref={listRef}
      className={`relative ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={commit}
      onPointerCancel={commit}
      style={{ touchAction: "pan-y" }}
    >
      {/* the gliding pill — sits behind the tabs */}
      {box ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 h-full ${indicatorClassName}`}
          style={{
            transform: `translate3d(${box.x}px, 0, 0)`,
            width: box.w,
            transition,
            willChange: "transform, width",
            ...indicatorStyle,
          }}
        />
      ) : null}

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
  );
}
