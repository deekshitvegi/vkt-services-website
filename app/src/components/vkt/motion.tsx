/* VKT motion utilities — all client-side. Lenis smooth scroll bridged to
 * GSAP ScrollTrigger, reduced-motion detection, and a mount gate. */
import { useEffect, useRef, useState, type ReactNode } from "react";

export function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <>{children}</> : <>{fallback}</>;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Installs Lenis smooth scroll + GSAP ScrollTrigger bridge for the page.
 * Renders nothing. Skips itself entirely under prefers-reduced-motion. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let destroyed = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] =
        await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
      if (destroyed) return;

      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        autoRaf: false,
        lerp: 0.115,
        wheelMultiplier: 1,
        // Let nested scrollers own their wheel: the page Lenis ignores anything
        // inside a [data-lenis-prevent] (native scroll) or [data-vkt-scroll]
        // (its own scoped Lenis, e.g. SmoothScrollBox in the product modal).
        prevent: (node: HTMLElement) =>
          !!node.closest("[data-lenis-prevent],[data-vkt-scroll]"),
      });

      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      cleanup = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    })();

    return () => {
      destroyed = true;
      cleanup?.();
    };
  }, []);

  return null;
}

/** A scoped Lenis smooth-scroll container (for overlays like the product modal)
 * so its own scroll feels like the rest of the site. Marked [data-vkt-scroll]
 * so the page-level Lenis hands off wheel events to it. Always renders a native
 * overflow scroller underneath, so scrolling still works if Lenis or JS is
 * unavailable (reduced-motion, load failure). onEmptyClick fires when the
 * padding/backdrop area (not the inner content) is clicked. */
export function SmoothScrollBox({
  className = "",
  contentClassName = "",
  onEmptyClick,
  children,
}: {
  className?: string;
  contentClassName?: string;
  onEmptyClick?: () => void;
  children: ReactNode;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    let destroyed = false;
    let cleanup: (() => void) | undefined;
    void (async () => {
      const { default: Lenis } = await import("lenis");
      if (destroyed) return;
      const lenis = new Lenis({ wrapper, content, lerp: 0.12, wheelMultiplier: 1 });
      let raf = requestAnimationFrame(function loop(time: number) {
        lenis.raf(time);
        raf = requestAnimationFrame(loop);
      });
      cleanup = () => {
        cancelAnimationFrame(raf);
        lenis.destroy();
      };
    })();

    return () => {
      destroyed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      data-vkt-scroll
      className={`overflow-y-auto overscroll-contain ${className}`}
    >
      <div
        ref={contentRef}
        className={contentClassName}
        onClick={(e) => {
          if (onEmptyClick && e.target === contentRef.current) onEmptyClick();
        }}
      >
        {children}
      </div>
    </div>
  );
}

