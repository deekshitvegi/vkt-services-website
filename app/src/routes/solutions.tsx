import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientOnly } from "../components/vkt/motion";
import { TiltCard } from "../components/vkt/chrome";
import { Reveal } from "../components/vkt/scroll-effects";
import { PageShell, PageHero } from "../components/vkt/page-shell";

export const Route = createFileRoute("/solutions")({
  head: () => ({
    meta: [
      { title: "Solutions | VKT Services" },
      {
        name: "description",
        content:
          "End-to-end communication and security solutions from VKT Services: two-way radio systems, mission-critical TETRA, broadband PoC dispatch, body-worn and surveillance, access control and RF infrastructure.",
      },
    ],
  }),
  component: Solutions,
});

const SOLUTIONS = [
  {
    title: "Two-way radio systems",
    body: "DMR handsets, mobiles, repeaters and Tier-III trunking designed, licensed and deployed for reliable site-wide voice.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
        <path d="M10 2.5V1M14 2.5V1M10 6.5h4" />
        <circle cx="12" cy="14" r="3.2" />
      </svg>
    ),
  },
  {
    title: "Mission-critical TETRA",
    body: "Encrypted, instant group communication for public safety, transport and energy, engineered to stay up when it matters most.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <path d="M12 3l7.5 3v5.5c0 4.7-3.2 8.1-7.5 9.5-4.3-1.4-7.5-4.8-7.5-9.5V6z" />
        <path d="M9.2 12l2 2 3.6-3.8" />
      </svg>
    ),
  },
  {
    title: "Broadband PoC & dispatch",
    body: "Push-to-talk over 4G/LTE and Wi-Fi with map-based dispatch, live video and unlimited nationwide range.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <circle cx="12" cy="12" r="2.4" />
        <path d="M7.5 7.5a6 6 0 0 0 0 9M16.5 16.5a6 6 0 0 0 0-9M4.7 4.7a10 10 0 0 0 0 14.6M19.3 19.3a10 10 0 0 0 0-14.6" />
      </svg>
    ),
  },
  {
    title: "Body-worn & surveillance",
    body: "4G body cameras, CCTV and digital evidence management for a secure, court-ready chain of custody.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <rect x="3" y="6" width="18" height="13" rx="2.5" />
        <circle cx="12" cy="12.5" r="3.2" />
        <path d="M8 6l1.2-2h5.6L16 6" />
      </svg>
    ),
  },
  {
    title: "Security & access control",
    body: "Biometrics, X-ray baggage and under-vehicle scanners, metal detectors and access systems for controlled sites.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <path d="M12 3l7 3v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z" />
        <circle cx="12" cy="10.5" r="1.8" />
        <path d="M12 12.3V15" />
      </svg>
    ),
  },
  {
    title: "RF infrastructure & coverage",
    body: "Antennas, combiners, duplexers and filters, plus site surveys and coverage planning to get signal everywhere you work.",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-7 w-7"
      >
        <path d="M12 21V8" />
        <path d="M8.5 5.5a5 5 0 0 1 7 0M6 3a8.5 8.5 0 0 1 12 0" />
        <circle cx="12" cy="6.5" r="1.4" />
      </svg>
    ),
  },
];

const INDUSTRIES = [
  { name: "Public safety", image: "/assets/solutions/public-safety.jpg" },
  { name: "Transportation & logistics", image: "/assets/solutions/transportation.jpg" },
  { name: "Construction & mining", image: "/assets/solutions/construction.jpg" },
  { name: "Hospitality & events", image: "/assets/solutions/hospitality.jpg" },
  { name: "Manufacturing", image: "/assets/solutions/manufacturing.jpg" },
  { name: "Security operations", image: "/assets/solutions/security.jpg" },
];

const PROCESS = [
  { step: "01", title: "Consult", body: "We learn your site, fleet size and coverage challenges." },
  {
    step: "02",
    title: "Design",
    body: "We engineer the right system, licensing and RF plan around them.",
  },
  {
    step: "03",
    title: "Deploy",
    body: "Our certified team installs, programs and commissions on site.",
  },
  {
    step: "04",
    title: "Maintain",
    body: "We keep it running with support, spares and maintenance contracts.",
  },
];

function Solutions() {
  return (
    <PageShell>
      <PageHero label="SOLUTIONS" title="Built around your operation">
        VKT Services does not just sell devices. We design, deploy and maintain complete
        communication and security systems, matched to how your teams actually work and the
        environments they work in.
      </PageHero>

      {/* solution cards */}
      <section className="relative mx-auto max-w-6xl px-6 py-14">
        <Reveal className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" stagger={0.1}>
          {SOLUTIONS.map((s) => (
            <div data-reveal key={s.title}>
              <ClientOnly
                fallback={
                  <div className="glass glass-glow h-full p-7">
                    <div style={{ color: "var(--vkt-eyebrow)" }}>{s.icon}</div>
                    <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                    <p
                      className="mt-2 text-[14px] leading-relaxed"
                      style={{ color: "var(--vkt-text-muted)" }}
                    >
                      {s.body}
                    </p>
                  </div>
                }
              >
                <TiltCard className="glass glass-glow h-full p-7">
                  <div style={{ color: "var(--vkt-eyebrow)" }}>{s.icon}</div>
                  <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                  <p
                    className="mt-2 text-[14px] leading-relaxed"
                    style={{ color: "var(--vkt-text-muted)" }}
                  >
                    {s.body}
                  </p>
                </TiltCard>
              </ClientOnly>
            </div>
          ))}
        </Reveal>
      </section>

      {/* industries */}
      <section className="relative mx-auto max-w-6xl px-6 py-16">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            INDUSTRIES WE SERVE
          </p>
          <h2 data-reveal className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Trusted where communication is critical
          </h2>
        </Reveal>
        <Reveal className="mt-10 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3" stagger={0.09}>
          {INDUSTRIES.map((i) => (
            <div data-reveal key={i.name} className="glass group overflow-hidden p-2">
              <div className="relative overflow-hidden rounded-[18px]">
                <img
                  src={i.image}
                  alt={i.name}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                />
                <div
                  className="absolute inset-x-0 bottom-0 h-1/2"
                  style={{ background: "linear-gradient(transparent, rgba(0,0,0,0.62))" }}
                  aria-hidden="true"
                />
                <p className="absolute bottom-3 left-4 right-4 text-[14px] font-semibold text-white">
                  {i.name}
                </p>
              </div>
            </div>
          ))}
        </Reveal>
      </section>

      {/* process */}
      <section className="relative mx-auto max-w-6xl px-6 py-16">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            HOW WE WORK
          </p>
          <h2 data-reveal className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            From first call to lifelong upkeep
          </h2>
        </Reveal>
        <Reveal className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4" stagger={0.1}>
          {PROCESS.map((p) => (
            <div data-reveal key={p.step} className="glass glass-strong p-6">
              <p
                className="font-mono text-2xl font-bold tabular-nums"
                style={{ color: "var(--vkt-eyebrow)" }}
              >
                {p.step}
              </p>
              <h3 className="mt-3 text-lg font-semibold">{p.title}</h3>
              <p
                className="mt-2 text-[13.5px] leading-relaxed"
                style={{ color: "var(--vkt-text-muted)" }}
              >
                {p.body}
              </p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-4xl px-6 pt-8 pb-16">
        <Reveal>
          <div
            data-reveal
            className="glass glass-glow relative overflow-hidden p-10 text-center sm:p-14"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  "radial-gradient(ellipse 70% 90% at 50% 110%, rgba(176,30,36,0.35), transparent 60%)",
              }}
              aria-hidden="true"
            />
            <h2 className="relative text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Let's design the right system for your site
            </h2>
            <p className="relative mt-4 text-[15.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              Explore the full catalog or tell us about your project and we will scope it with you.
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.96]"
                style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
              >
                Browse the catalog
              </Link>
              <Link
                to="/contact"
                className="glass inline-flex items-center rounded-full px-7 py-3.5 text-[15px] font-semibold"
                style={{ borderRadius: 999 }}
              >
                Talk to us
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PageShell>
  );
}
