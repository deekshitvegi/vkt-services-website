/* The VKT track-record stats — clean, theme-aware glass cards (light on light,
 * dark on dark) so they sit naturally on any page in either theme. Used on
 * Home and About. */
import { ClientOnly } from "./motion";
import { CountUp, Reveal } from "./scroll-effects";

const STATS = [
  { value: 18, suffix: "+", label: "Years of experience" },
  { value: 500, suffix: "+", label: "Satisfied clients" },
  { value: 1000, suffix: "+", label: "Projects completed" },
  { value: 50, suffix: "+", label: "Certified professionals" },
];

export function StatStrip() {
  return (
    <section className="relative px-6 py-16">
      {/* faint brand glow so the band has presence without a heavy panel */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-40 max-w-4xl -translate-y-1/2 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse 60% 100% at 50% 50%, var(--vkt-red-soft), transparent 70%)",
        }}
        aria-hidden="true"
      />
      <Reveal className="relative mx-auto max-w-6xl" stagger={0.1}>
        <p
          data-reveal
          className="text-center font-mono text-xs tracking-[0.3em]"
          style={{ color: "var(--vkt-eyebrow)" }}
        >
          BY THE NUMBERS
        </p>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-4">
          {STATS.map((s) => (
            <div
              data-reveal
              key={s.label}
              className="glass glass-strong glass-glow p-6 text-center sm:p-7"
            >
              <p
                className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl"
                style={{ color: "var(--vkt-eyebrow)" }}
              >
                <ClientOnly
                  fallback={
                    <span>
                      {s.value}
                      {s.suffix}
                    </span>
                  }
                >
                  <CountUp value={s.value} suffix={s.suffix} />
                </ClientOnly>
              </p>
              <p
                className="mt-2 text-[12.5px] font-medium sm:text-[13px]"
                style={{ color: "var(--vkt-text-muted)" }}
              >
                {s.label}
              </p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
