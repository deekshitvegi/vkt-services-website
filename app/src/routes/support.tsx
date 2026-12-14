import { createFileRoute, Link } from "@tanstack/react-router";
import { ClientOnly } from "../components/vkt/motion";
import { TiltCard } from "../components/vkt/chrome";
import { Reveal } from "../components/vkt/scroll-effects";
import { PageShell, PageHero } from "../components/vkt/page-shell";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Support | VKT Services" },
      {
        name: "description",
        content:
          "VKT Services support: installation and commissioning, annual maintenance contracts, repair and spares, programming, training and warranty support, delivered by certified professionals.",
      },
    ],
  }),
  component: Support,
});

const SERVICES = [
  {
    title: "Installation & commissioning",
    body: "Site survey, mounting, RF alignment and programming so your system works from day one.",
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
        <path d="M14.5 6.5a4 4 0 0 0-5.6 4.7L3 17.1a2 2 0 1 0 2.8 2.8l5.9-5.9a4 4 0 0 0 4.7-5.6l-2.6 2.6-2.3-.7-.7-2.3z" />
      </svg>
    ),
  },
  {
    title: "Annual maintenance (AMC)",
    body: "Scheduled preventive maintenance and priority response to keep uptime high across your fleet.",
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
        <path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6 6l1.5 1.5M16.5 16.5L18 18M18 6l-1.5 1.5M7.5 16.5L6 18" />
        <circle cx="12" cy="12" r="3.4" />
      </svg>
    ),
  },
  {
    title: "Repair & spares",
    body: "Bench repair, genuine spare parts, batteries, antennas and accessories to extend equipment life.",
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
        <path d="M3 7h13v7H3zM16 10h3l2 2v2h-5z" />
        <circle cx="7" cy="17" r="1.6" />
        <circle cx="17.5" cy="17" r="1.6" />
      </svg>
    ),
  },
  {
    title: "Programming & configuration",
    body: "Channel plans, talkgroups, encryption and feature setup, tailored to how your teams operate.",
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
        <path d="M8 9l-3 3 3 3M16 9l3 3-3 3M13 6l-2 12" />
      </svg>
    ),
  },
  {
    title: "Training",
    body: "Practical operator and administrator training so your staff get the most from every device.",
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
        <path d="M12 4l9 4-9 4-9-4 9-4z" />
        <path d="M6 10v4c0 1.5 2.7 3 6 3s6-1.5 6-3v-4" />
      </svg>
    ),
  },
  {
    title: "Warranty support",
    body: "As an authorized partner we handle warranty claims for Hytera, Motorola and Kenwood equipment.",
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
];

const FAQ = [
  {
    q: "Do you install and maintain the equipment you supply?",
    a: "Yes. VKT Services provides end-to-end service, from site survey and installation to programming, maintenance and repair, delivered by our certified team.",
  },
  {
    q: "Are you an authorized dealer?",
    a: "We are an authorized partner for Hytera and also supply Motorola Solutions and Kenwood, with full warranty support on the products we sell.",
  },
  {
    q: "Do you offer annual maintenance contracts?",
    a: "Yes. We offer AMC plans with scheduled preventive maintenance and priority response, sized to your fleet and sites.",
  },
  {
    q: "Can you help with licensing and coverage planning?",
    a: "We assist with frequency licensing guidance, RF site surveys and coverage planning so your system performs where you need it.",
  },
  {
    q: "How do I get support for existing equipment?",
    a: "Call +91 99891 06669 or email vktechn@gmail.com with your equipment details, or use the contact form and our team will get back to you.",
  },
];

function Support() {
  return (
    <PageShell>
      <PageHero label="SUPPORT" title="We keep you on the air">
        Reliable equipment is only half the job. Our certified engineers install, program, maintain
        and repair your communication and security systems for their whole life, so your teams are
        never off the network.
      </PageHero>

      {/* services */}
      <section className="relative mx-auto max-w-6xl px-6 py-14">
        <Reveal className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" stagger={0.1}>
          {SERVICES.map((s) => (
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

      {/* FAQ */}
      <section className="relative mx-auto max-w-3xl px-6 py-16">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            FREQUENTLY ASKED
          </p>
          <h2 data-reveal className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Support questions, answered
          </h2>
        </Reveal>
        <Reveal className="mt-8 flex flex-col gap-3" stagger={0.08}>
          {FAQ.map((f) => (
            <details data-reveal key={f.q} className="glass group p-5 [&_svg]:open:rotate-45">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold">
                {f.q}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="h-5 w-5 shrink-0 transition-transform duration-300"
                  style={{ color: "var(--vkt-eyebrow)" }}
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p
                className="mt-3 text-[14px] leading-relaxed"
                style={{ color: "var(--vkt-text-muted)" }}
              >
                {f.a}
              </p>
            </details>
          ))}
        </Reveal>
      </section>

      {/* CTA */}
      <section className="relative mx-auto max-w-4xl px-6 pt-4 pb-16">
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
              Need service or spares?
            </h2>
            <p className="relative mt-4 text-[15.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              Our support team is ready to help with installation, maintenance and repairs.
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
              <a
                href="tel:+919989106669"
                className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.96]"
                style={{ background: "var(--vkt-red)", boxShadow: "0 1px 2px rgba(0,0,0,0.18)" }}
              >
                +91 99891 06669
              </a>
              <Link
                to="/contact"
                className="glass inline-flex items-center rounded-full px-7 py-3.5 text-[15px] font-semibold"
                style={{ borderRadius: 999 }}
              >
                Contact support
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </PageShell>
  );
}
