/* Scroll effects: GSAP-driven reveals, parallax layers, the pinned
 * scrollytelling section, count-up stats and the scroll progress meter.
 * Everything degrades to static under prefers-reduced-motion. */
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

type GsapModules = {
  gsap: typeof import("gsap").gsap;
  ScrollTrigger: typeof import("gsap/ScrollTrigger").ScrollTrigger;
};

async function loadGsap(): Promise<GsapModules | null> {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return null;
  const [{ gsap }, { ScrollTrigger }] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
  ]);
  gsap.registerPlugin(ScrollTrigger);
  return { gsap, ScrollTrigger };
}

/* ---------------- Word-by-word headline rise ---------------- */

export function WordRise({
  text,
  className = "",
  delay = 0,
  as: Tag = "h1",
}: {
  text: string;
  className?: string;
  delay?: number;
  as?: "h1" | "h2" | "p";
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    void (async () => {
      const mods = await loadGsap();
      if (!mods || cancelled) return;
      const { gsap } = mods;
      const words = el.querySelectorAll<HTMLElement>("[data-word]");
      // fires on mount (screenshot-safe): animate FROM below, TO resting state
      gsap.fromTo(
        words,
        { yPercent: 110, rotate: 3 },
        {
          yPercent: 0,
          rotate: 0,
          duration: 1.15,
          ease: "elastic.out(1, 0.72)",
          stagger: 0.07,
          delay,
        },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [delay]);

  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden pb-[0.08em] align-bottom"
          aria-hidden="true"
        >
          <span data-word className="inline-block will-change-transform">
            {w}
            {"\u00A0"}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/* ---------------- Scroll-staggered reveal group ---------------- */

export function Reveal({
  children,
  className = "",
  y = 44,
  stagger = 0.1,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  stagger?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let cancelled = false;
    let triggers: Array<{ kill: () => void }> = [];
    void (async () => {
      const mods = await loadGsap();
      if (!mods || cancelled) return;
      const { gsap } = mods;
      const items = el.querySelectorAll<HTMLElement>("[data-reveal]");
      // transform-only scrub-in (opacity stays 1 → screenshot-safe)
      items.forEach((item, i) => {
        const tween = gsap.fromTo(
          item,
          { y },
          {
            y: 0,
            ease: "power3.out",
            duration: 0.9,
            delay: i * stagger,
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              toggleActions: "play none none none",
            },
          },
        );
        if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
      });
    })();
    return () => {
      cancelled = true;
      triggers.forEach((t) => t.kill());
    };
  }, [y, stagger]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/* ---------------- Parallax layer ---------------- */

export function Parallax({
  children,
  speed = -0.18,
  className = "",
}: {
  children: ReactNode;
  /** negative = moves slower than scroll (background feel) */
  speed?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    let st: { kill: () => void } | undefined;
    void (async () => {
      const mods = await loadGsap();
      if (!mods || cancelled) return;
      const { gsap } = mods;
      const tween = gsap.to(el, {
        yPercent: speed * 100,
        ease: "none",
        scrollTrigger: {
          trigger: el.parentElement ?? el,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
      st = tween.scrollTrigger;
    })();
    return () => {
      cancelled = true;
      st?.kill();
    };
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ willChange: "transform" }}>
      {children}
    </div>
  );
}

/* ---------------- Scroll progress signal meter ---------------- */

export function SignalMeter() {
  const barRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bar = barRef.current;
    const pct = pctRef.current;
    if (!bar || !pct) return;

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const h = document.documentElement;
        const max = h.scrollHeight - h.clientHeight;
        const p = max > 0 ? Math.min(1, h.scrollTop / max) : 0;
        bar.style.transform = `scaleX(${p})`;
        pct.textContent = `${Math.round(p * 100)}`;
        // accent shifts hue-intensity with progress
        bar.style.filter = `saturate(${0.8 + p * 0.8}) brightness(${1 + p * 0.35})`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      {/* top progress line */}
      <div className="fixed inset-x-0 top-0 z-[60] h-[2.5px]">
        <div
          ref={barRef}
          className="h-full w-full origin-left"
          style={{
            transform: "scaleX(0)",
            background:
              "linear-gradient(90deg, var(--vkt-red), var(--vkt-red-hot))",
            boxShadow: "0 0 12px rgba(224,58,65,0.6)",
            willChange: "transform",
          }}
        />
      </div>
      {/* signal readout bottom-left */}
      <div
        className="fixed bottom-5 left-5 z-[60] hidden items-center gap-2 font-mono text-[11px] tracking-widest md:flex"
        style={{ color: "var(--vkt-text-faint)" }}
        aria-hidden="true"
      >
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{
            background: "var(--vkt-red-hot)",
            boxShadow: "0 0 8px var(--vkt-red-hot)",
          }}
        />
        SIGNAL <span ref={pctRef}>0</span>%
      </div>
    </>
  );
}

/* ---------------- Count-up stat ---------------- */

export function CountUp({
  value,
  suffix = "",
  className = "",
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return;
    }

    let cancelled = false;
    let st: { kill: () => void } | undefined;
    void (async () => {
      const mods = await loadGsap();
      if (!mods || cancelled) return;
      const { gsap } = mods;
      const state = { n: 0 };
      const tween = gsap.to(state, {
        n: value,
        duration: 1.9,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 90%" },
        onUpdate: () => {
          el.textContent = `${Math.round(state.n)}${suffix}`;
        },
        onComplete: () => setDone(true),
      });
      st = tween.scrollTrigger;
    })();
    return () => {
      cancelled = true;
      st?.kill();
    };
  }, [value, suffix]);

  return (
    <span ref={ref} className={className}>
      {done ? `${value}${suffix}` : `${value}${suffix}`}
    </span>
  );
}

/* ---------------- Pinned scrollytelling ---------------- */

export type Channel = {
  code: string;
  title: string;
  body: string;
  image: string;
  imageAlt: string;
};

export function ScrollyChannels({ channels }: { channels: Channel[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || reduced) return;

    let cancelled = false;
    let triggers: Array<{ kill: () => void }> = [];
    void (async () => {
      const mods = await loadGsap();
      if (!mods || cancelled) return;
      const { ScrollTrigger } = mods;
      const steps = root.querySelectorAll<HTMLElement>("[data-step]");
      steps.forEach((step, i) => {
        const st = ScrollTrigger.create({
          trigger: step,
          start: "top center",
          end: "bottom center",
          onEnter: () => setActive(i),
          onEnterBack: () => setActive(i),
        });
        triggers.push(st);
      });
    })();
    return () => {
      cancelled = true;
      triggers.forEach((t) => t.kill());
    };
  }, [reduced]);

  /* Reduced motion: flat list, no pinning */
  if (reduced) {
    return (
      <div className="flex flex-col gap-10">
        {channels.map((c) => (
          <div key={c.code} className="glass glass-glow grid gap-6 p-8 md:grid-cols-2">
            <img
              src={c.image}
              alt={c.imageAlt}
              className="mx-auto max-h-72 object-contain"
              loading="lazy"
            />
            <div>
              <p className="font-mono text-xs tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
                {c.code}
              </p>
              <h3 className="mt-2 text-2xl font-semibold">{c.title}</h3>
              <p className="mt-3 leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
                {c.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative md:grid md:grid-cols-2 md:gap-12">
      {/* pinned visual: sticky product stage */}
      <div className="sticky top-0 flex h-[100svh] items-center justify-center">
        <div className="glass glass-glow relative flex h-[420px] w-full max-w-[420px] items-center justify-center overflow-hidden md:h-[480px]">
          {/* faint grid backdrop */}
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                "linear-gradient(var(--vkt-line) 1px, transparent 1px), linear-gradient(90deg, var(--vkt-line) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
            aria-hidden="true"
          />
          {channels.map((c, i) => (
            <img
              key={c.code}
              src={c.image}
              alt={i === active ? c.imageAlt : ""}
              className="absolute max-h-[75%] max-w-[70%] object-contain drop-shadow-[0_24px_48px_rgba(0,0,0,0.4)]"
              style={{
                opacity: i === active ? 1 : 0,
                transform:
                  i === active
                    ? "translateY(0) scale(1)"
                    : i < active
                      ? "translateY(-26px) scale(0.94)"
                      : "translateY(26px) scale(0.94)",
                transition:
                  "opacity 0.55s ease, transform 0.75s cubic-bezier(0.22,1,0.36,1)",
              }}
              loading={i === 0 ? "eager" : "lazy"}
            />
          ))}
          {/* channel readout */}
          <div
            className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-2 font-mono text-[11px] tracking-[0.28em]"
            style={{ color: "var(--vkt-text-faint)" }}
            aria-hidden="true"
          >
            {channels.map((c, i) => (
              <span
                key={c.code}
                className="inline-block h-1 rounded-full transition-all duration-500"
                style={{
                  width: i === active ? 26 : 10,
                  background:
                    i === active ? "var(--vkt-red-hot)" : "var(--vkt-line)",
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* scrolling captions */}
      <div className="flex flex-col">
        {channels.map((c, i) => (
          <div
            key={c.code}
            data-step
            className="flex min-h-[88svh] items-center py-16"
          >
            <div
              className="max-w-md transition-all duration-500"
              style={{
                opacity: active === i ? 1 : 0.55,
                transform: active === i ? "translateX(0)" : "translateX(10px)",
              }}
            >
              <p
                className="font-mono text-xs tracking-[0.3em]"
                style={{ color: "var(--vkt-red-hot)" }}
              >
                {c.code}
              </p>
              <h3 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">
                {c.title}
              </h3>
              <p
                className="mt-4 text-[15.5px] leading-relaxed"
                style={{ color: "var(--vkt-text-muted)" }}
              >
                {c.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


