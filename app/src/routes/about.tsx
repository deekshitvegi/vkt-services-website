import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientOnly } from "../components/vkt/motion";
import { TiltCard } from "../components/vkt/chrome";
import { Reveal } from "../components/vkt/scroll-effects";
import { PageShell, PageHero } from "../components/vkt/page-shell";
import { StatStrip } from "../components/vkt/stat-strip";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About | VKT Services" },
      {
        name: "description",
        content:
          "VKT Services is a Secunderabad-based provider of professional communication and security solutions since 2008, led by founder Venkata Krishnam Naidu Vegi.",
      },
    ],
  }),
  component: About,
});

const sw = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const VALUES = [
  {
    title: "Reliability",
    body: "When communication is critical, our systems have to work every time. Dependability is the standard we build to.",
    icon: (
      <svg viewBox="0 0 24 24" {...sw} className="h-6 w-6">
        <path d="M12 3l7.5 3v5.5c0 4.7-3.2 8.1-7.5 9.5-4.3-1.4-7.5-4.8-7.5-9.5V6z" />
        <path d="M9.2 12l2 2 3.6-3.8" />
      </svg>
    ),
  },
  {
    title: "Integrity",
    body: "Honest advice, genuine products and fair dealing. We recommend what actually fits your operation.",
    icon: (
      <svg viewBox="0 0 24 24" {...sw} className="h-6 w-6">
        <path d="M12 3v18M5.5 7L12 3l6.5 4M5.5 7v5c0 3.5 2.7 6.4 6.5 7.5 3.8-1.1 6.5-4 6.5-7.5V7" />
      </svg>
    ),
  },
  {
    title: "Expertise",
    body: "Certified engineers with deep knowledge of DMR, TETRA, PoC and security systems in demanding environments.",
    icon: (
      <svg viewBox="0 0 24 24" {...sw} className="h-6 w-6">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v4l2.8 2.8" />
      </svg>
    ),
  },
  {
    title: "Partnership",
    body: "We stay with our clients for the long term, through design, deployment and years of maintenance.",
    icon: (
      <svg viewBox="0 0 24 24" {...sw} className="h-6 w-6">
        <path d="M8.5 13.5L12 17l7-7a3.1 3.1 0 0 0-4.4-4.4L12 8.2l-2.6-2.6A3.1 3.1 0 0 0 5 10z" />
      </svg>
    ),
  },
];

const DOES = [
  {
    t: "Two-way radios",
    d: "DMR and analog handsets, mobiles and repeaters from Hytera, Motorola and Kenwood.",
  },
  {
    t: "Radio repeaters & RF",
    d: "Repeaters, antennas, combiners and filters to extend and harden coverage.",
  },
  {
    t: "Security & surveillance",
    d: "Body-worn cameras, CCTV, X-ray baggage and under-vehicle scanning systems.",
  },
  {
    t: "Access control",
    d: "Biometric attendance, face and fingerprint devices, metal detectors and barriers.",
  },
  {
    t: "Installation & maintenance",
    d: "Design, installation, programming, repair and long-term maintenance.",
  },
  {
    t: "Specialised equipment",
    d: "Guard tour systems, ANPR and wireless audio for specialised deployments.",
  },
];

function About() {
  return (
    <PageShell>
      <PageHero label="SINCE 2008" title="Eighteen years on the air">
        VKT Services is a Secunderabad-based wholesale trader and service provider specialising in
        two-way radios, radio repeaters and security equipment. What began as a commitment to
        reliable communication tools has grown into a comprehensive partnership covering design,
        installation and lifelong maintenance.
      </PageHero>

      {/* story + founder */}
      <section className="relative mx-auto max-w-6xl px-6 py-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <p
              data-reveal
              className="font-mono text-xs tracking-[0.3em]"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              OUR STORY
            </p>
            <h2 data-reveal className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Built on signals that never drop
            </h2>
            <p
              data-reveal
              className="mt-5 text-[15.5px] leading-relaxed"
              style={{ color: "var(--vkt-text-muted)" }}
            >
              Established in 2008, VKT Services specialises in two-way radios (walkie-talkies),
              radio repeaters and security and communication equipment such as CCTV cameras,
              biometric systems and X-ray baggage scanners. Alongside supply, we provide
              installation and maintenance services for the systems we deliver.
            </p>
            <p
              data-reveal
              className="mt-4 text-[15.5px] leading-relaxed"
              style={{ color: "var(--vkt-text-muted)" }}
            >
              As an authorized partner for Hytera and a supplier of Motorola Solutions and Kenwood,
              we bring the right products and the engineering know-how to make them perform, backed
              by full warranty support.
            </p>
            <div data-reveal className="mt-7">
              <Link to="/products" className="link-draw text-[15px] font-semibold">
                Browse what we supply
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </div>
          </Reveal>

          <Reveal>
            <blockquote data-reveal className="glass glass-glow relative overflow-hidden p-9">
              <div
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                  background:
                    "radial-gradient(ellipse 80% 80% at 100% 0%, rgba(176,30,36,0.25), transparent 60%)",
                }}
                aria-hidden="true"
              />
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="relative h-8 w-8"
                style={{ color: "var(--vkt-eyebrow)" }}
              >
                <path
                  d="M10 8c-2.5.8-4 2.7-4 5.5V17h5v-5H8.5c0-1.6.9-2.7 2.5-3.2zm9 0c-2.5.8-4 2.7-4 5.5V17h5v-5h-2.5c0-1.6.9-2.7 2.5-3.2z"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="relative mt-5 text-[17px] leading-relaxed font-medium">
                Since our inception in 2008, our mission has been simple: to provide robust,
                reliable and innovative solutions that empower our clients to communicate
                effectively and operate securely.
              </p>
              <footer className="relative mt-7 flex items-center gap-5">
                <img
                  src="/assets/about/ceo-profile.jpg"
                  alt="Venkata Krishnam Naidu Vegi, CEO and Founder of VKT Services"
                  width={112}
                  height={112}
                  className="h-24 w-24 shrink-0 rounded-full object-cover sm:h-28 sm:w-28"
                  style={{ boxShadow: "0 0 0 2.5px var(--vkt-red), 0 6px 20px rgba(0,0,0,0.3)" }}
                />
                <div>
                  <p className="text-[16px] font-semibold sm:text-[17px]">
                    Venkata Krishnam Naidu Vegi
                  </p>
                  <p className="text-[13.5px]" style={{ color: "var(--vkt-text-muted)" }}>
                    CEO &amp; Founder, VKT Services
                  </p>
                </div>
              </footer>
            </blockquote>
          </Reveal>
        </div>
      </section>

      {/* track record */}
      <StatStrip />

      {/* mission / vision */}
      <section className="relative mx-auto max-w-6xl px-6 py-14">
        <Reveal className="grid gap-6 md:grid-cols-2" stagger={0.12}>
          <div data-reveal className="glass glass-glow p-8">
            <p
              className="font-mono text-xs tracking-[0.3em]"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              MISSION
            </p>
            <p className="mt-4 text-[16.5px] leading-relaxed font-medium">
              To provide robust, reliable and innovative solutions that empower our clients to
              communicate effectively and operate securely.
            </p>
          </div>
          <div data-reveal className="glass glass-glow p-8">
            <p
              className="font-mono text-xs tracking-[0.3em]"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              VISION
            </p>
            <p className="mt-4 text-[16.5px] leading-relaxed font-medium">
              To be India's most trusted partner for mission-critical communication and security,
              known for engineering that simply works.
            </p>
          </div>
        </Reveal>
      </section>

      {/* values */}
      <section className="relative mx-auto max-w-6xl px-6 py-14">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            WHAT WE STAND FOR
          </p>
          <h2 data-reveal className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Our values
          </h2>
        </Reveal>
        <Reveal className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" stagger={0.1}>
          {VALUES.map((v) => (
            <div data-reveal key={v.title}>
              <ClientOnly
                fallback={
                  <div className="glass glass-glow h-full p-6">
                    <div style={{ color: "var(--vkt-eyebrow)" }}>{v.icon}</div>
                    <h3 className="mt-4 text-lg font-semibold">{v.title}</h3>
                    <p
                      className="mt-2 text-[13.5px] leading-relaxed"
                      style={{ color: "var(--vkt-text-muted)" }}
                    >
                      {v.body}
                    </p>
                  </div>
                }
              >
                <TiltCard className="glass glass-glow h-full p-6">
                  <div style={{ color: "var(--vkt-eyebrow)" }}>{v.icon}</div>
                  <h3 className="mt-4 text-lg font-semibold">{v.title}</h3>
                  <p
                    className="mt-2 text-[13.5px] leading-relaxed"
                    style={{ color: "var(--vkt-text-muted)" }}
                  >
                    {v.body}
                  </p>
                </TiltCard>
              </ClientOnly>
            </div>
          ))}
        </Reveal>
      </section>

      {/* what we do — one panel, compact checklist */}
      <section className="relative mx-auto max-w-6xl px-6 py-14">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            CAPABILITIES
          </p>
          <h2 data-reveal className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            What we do
          </h2>
          <div data-reveal className="glass glass-glow mt-10 p-7 sm:p-9">
            <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
              {DOES.map((d) => (
                <div key={d.t} className="flex items-start gap-3">
                  <span
                    className="mt-[7px] inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ background: "var(--vkt-red-hot)" }}
                    aria-hidden="true"
                  />
                  <p className="text-[14.5px] leading-relaxed">
                    <span className="font-semibold">{d.t}.</span>{" "}
                    <span style={{ color: "var(--vkt-text-muted)" }}>{d.d}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* partners + CTA */}
      <section className="relative mx-auto max-w-6xl px-6 pt-6 pb-16">
        <Reveal className="flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          <p
            data-reveal
            className="w-full text-center font-mono text-[11px] tracking-[0.32em]"
            style={{ color: "var(--vkt-text-faint)" }}
          >
            AUTHORIZED PARTNER NETWORK
          </p>
          {["HYTERA", "MOTOROLA SOLUTIONS", "KENWOOD"].map((b) => (
            <span
              data-reveal
              key={b}
              className="text-lg font-semibold tracking-[0.18em] opacity-60 sm:text-xl"
            >
              {b}
            </span>
          ))}
        </Reveal>
        <Reveal className="mt-14">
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
              Work with a partner who stays on the line
            </h2>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/products"
                className="inline-flex items-center rounded-full px-7 py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.96]"
                style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
              >
                Explore the catalog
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
