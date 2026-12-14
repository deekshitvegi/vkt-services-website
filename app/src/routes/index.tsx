import { createFileRoute } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";

import { BlocksView } from "../components/vkt/block-renderer";
import { ClientOnly, SmoothScroll } from "../components/vkt/motion";
import { Magnetic, TiltCard } from "../components/vkt/chrome";
import { HeroFilm } from "../components/vkt/hero-film";
import { useContent } from "../lib/site/use-content";
import { StatStrip } from "../components/vkt/stat-strip";
import {
  Parallax,
  Reveal,
  ScrollyChannels,
  SignalMeter,
  WordRise,
  type Channel,
} from "../components/vkt/scroll-effects";

/* Loads the stored home page, if one has been adopted. Reads the store through
 * a server fn rather than fetching the API, because the loader runs during SSR
 * where a relative fetch has no base URL to resolve against. */
const fetchHome = createServerFn({ method: "GET" }).handler(async () => {
  const { getPage } = await import("../lib/site/store.server");
  const page = await getPage("home");
  return page && page.published !== false ? page : null;
});

export const Route = createFileRoute("/")({
  loader: async () => ({ stored: await fetchHome() }),
  component: Index,
});

/* ---------------- content (from the company's existing site) ---------------- */

const CHANNELS: Channel[] = [
  {
    code: "CH 01 / DMR",
    title: "DMR radio systems",
    body: "Digital mobile radio for teams that cannot afford dropped calls: handsets, base and mobile units, repeaters, and Tier-III trunking from Hytera, Motorola and Kenwood, engineered for ultimate reliability.",
    image: "/assets/products/clean/hytera-hp788.png",
    imageAlt: "Hytera HP788 DMR handset",
  },
  {
    code: "CH 02 / TETRA",
    title: "TETRA mission-critical",
    body: "When communication is life-critical, in public safety, transport and energy, TETRA terminals and infrastructure deliver encrypted, instant group calling that stays up when everything else goes down.",
    image: "/assets/products/clean/hytera-pt310.png",
    imageAlt: "Hytera PT310 TETRA terminal",
  },
  {
    code: "CH 03 / AD-HOC",
    title: "Ad-hoc rapid deployment",
    body: "Self-forming mesh networks for the places infrastructure can't reach: emergency response, temporary sites, remote operations. Deploy a working voice network in minutes, not weeks.",
    image: "/assets/products/clean/hytera-e-pole-200.png",
    imageAlt: "Hytera E-Pole 200 ad-hoc communication node",
  },
  {
    code: "CH 04 / LICENSE-FREE",
    title: "License-free & accessories",
    body: "Instant communication without the paperwork. License-free radios plus the full ecosystem of batteries, chargers, antennas and audio accessories to keep every unit in the field mission-ready.",
    image: "/assets/products/clean/hytera-hp788-lf.png",
    imageAlt: "Hytera license-free radio",
  },
];

const CAPABILITIES = [
  {
    key: "home.cap1",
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
        <path d="M10 2.5V1M14 2.5V1" />
        <path d="M10 6.5h4" />
        <circle cx="12" cy="14" r="3.2" />
      </svg>
    ),
  },
  {
    key: "home.cap2",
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
        <circle cx="12" cy="11" r="3" />
      </svg>
    ),
  },
  {
    key: "home.cap3",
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
];

/* ---------------- page ---------------- */

/* One capability card. Its own component so each can call useContent; the icon
   stays in code because icons are design, not copy. */
function CapabilityCard({ cap }: { cap: (typeof CAPABILITIES)[number] }) {
  const title = useContent(`${cap.key}.title`);
  const body = useContent(`${cap.key}.body`);
  return (
    <>
      <div style={{ color: "var(--vkt-eyebrow)" }}>{cap.icon}</div>
      <h3 className="mt-6 text-xl font-semibold">{title}</h3>
      <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
        {body}
      </p>
    </>
  );
}

function Index() {
  /* Once the home page is adopted in /fullyeditmode it renders from the store,
     so sections can be reordered, removed or added. Until then - and if the
     stored page is ever deleted - the hand-built layout below is what ships.
     Adoption is therefore fully reversible. */
  const { stored } = Route.useLoaderData();
  if (stored) {
    return (
      <div className="relative overflow-x-clip">
        <ClientOnly>
          <SmoothScroll />
          <SignalMeter />
        </ClientOnly>
        <BlocksView blocks={stored.blocks} />
      </div>
    );
  }
  return <HandBuiltHome />;
}

function HandBuiltHome() {
  const trustEyebrow = useContent("home.trust.eyebrow");
  const capEyebrow = useContent("home.capabilities.eyebrow");
  const capTitle = useContent("home.capabilities.title");
  return (
    <div className="relative overflow-x-clip">
      <ClientOnly>
        <SmoothScroll />
        <SignalMeter />
      </ClientOnly>

      {/* ============ OPENING: PHOTOGRAPHIC SCROLL HERO ============
          Replaces the former split hero + tower scroll-film. Those pieces are
          still in the repo (hero-tower.jpg, ScrollFilm, /assets/film*), so this
          is a one-import revert.

          Photographs rather than 3D on purpose: three CG attempts read as
          "product pasted onto a backdrop", because matching a render to a
          plate's depth of field, grain and grade is a compositing problem, not
          a modelling one. The stills are whole captured scenes instead. */}
      <ClientOnly
        fallback={
          <section className="relative flex min-h-[100svh] items-center justify-center px-6">
            <div className="hero-shot hero-shot--shot-hero absolute inset-0" aria-hidden="true" />
            <div className="hero-film-veil absolute inset-0" aria-hidden="true" />
            <div className="relative z-10 max-w-2xl text-center">
              <h1 className="hero-wordmark">MEASURED</h1>
              <p className="mt-6 text-[15px]" style={{ color: "var(--vkt-text-muted)" }}>
                Mission-critical radio for teams whose work does not pause when the network does.
              </p>
            </div>
          </section>
        }
      >
        <HeroFilm />
      </ClientOnly>

      {/* ============ TRUST BAND ============ */}
      <section className="relative px-6 py-14">
        <Reveal className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-12 gap-y-6">
          <p
            data-reveal
            className="w-full text-center font-mono text-[11px] tracking-[0.32em]"
            style={{ color: "var(--vkt-text-faint)" }}
          >
            {trustEyebrow}
          </p>
          {["HYTERA", "MOTOROLA SOLUTIONS", "KENWOOD"].map((brand) => (
            <span
              data-reveal
              key={brand}
              className="text-lg font-semibold tracking-[0.18em] opacity-60 transition-opacity duration-300 hover:opacity-100 sm:text-xl"
            >
              {brand}
            </span>
          ))}
        </Reveal>
      </section>

      {/* ============ CAPABILITIES ============ */}
      <section className="relative mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            {capEyebrow}
          </p>
          <h2
            data-reveal
            className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl"
          >
            {capTitle}
          </h2>
        </Reveal>

        <Reveal className="mt-14 grid gap-6 md:grid-cols-3" stagger={0.14}>
          {CAPABILITIES.map((cap) => (
            <div data-reveal key={cap.key}>
              <ClientOnly
                fallback={
                  <div className="glass h-full p-8">
                    <CapabilityCard cap={cap} />
                  </div>
                }
              >
                <TiltCard className="glass h-full p-8">
                  <CapabilityCard cap={cap} />
                </TiltCard>
              </ClientOnly>
            </div>
          ))}
        </Reveal>
      </section>

      {/* ============ SCROLLYTELLING: THE CHANNELS ============ */}
      <section id="channels" className="relative mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <p
            data-reveal
            className="font-mono text-xs tracking-[0.3em]"
            style={{ color: "var(--vkt-eyebrow)" }}
          >
            TUNE THROUGH THE RANGE
          </p>
          <h2
            data-reveal
            className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl"
          >
            Four channels. Every situation covered.
          </h2>
        </Reveal>
        <div className="mt-6">
          <ClientOnly
            fallback={
              <div className="flex flex-col gap-10">
                {CHANNELS.map((c) => (
                  <div key={c.code} className="glass glass-glow grid gap-6 p-8 md:grid-cols-2">
                    <img
                      src={c.image}
                      alt={c.imageAlt}
                      className="mx-auto max-h-72 object-contain"
                      loading="lazy"
                    />
                    <div>
                      <p
                        className="font-mono text-xs tracking-[0.3em]"
                        style={{ color: "var(--vkt-eyebrow)" }}
                      >
                        {c.code}
                      </p>
                      <h3 className="mt-2 text-2xl font-semibold">{c.title}</h3>
                      <p
                        className="mt-3 leading-relaxed"
                        style={{ color: "var(--vkt-text-muted)" }}
                      >
                        {c.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            }
          >
            <ScrollyChannels channels={CHANNELS} />
          </ClientOnly>
        </div>
      </section>

      {/* ============ STATS ============ */}
      <StatStrip />

      {/* ============ ABOUT TEASER ============ */}
      <section className="relative mx-auto max-w-6xl px-6 py-24">
        <div className="grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <p
              data-reveal
              className="font-mono text-xs tracking-[0.3em]"
              style={{ color: "var(--vkt-eyebrow)" }}
            >
              SINCE 2008
            </p>
            <h2 data-reveal className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Eighteen years on the air
            </h2>
            <p
              data-reveal
              className="mt-5 text-[15.5px] leading-relaxed"
              style={{ color: "var(--vkt-text-muted)" }}
            >
              VKT Services is a wholesale trader and service provider based in Secunderabad,
              specializing in two-way radios, radio repeaters and security equipment — CCTV,
              biometrics, X-ray baggage scanners. What began as a commitment to reliable
              communication tools has grown into a comprehensive partnership covering design,
              installation and lifelong maintenance.
            </p>
            <div data-reveal className="mt-7">
              <a href="#" className="link-draw text-[15px] font-semibold">
                Learn our story
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </a>
            </div>
          </Reveal>

          <Reveal>
            <blockquote data-reveal className="glass glass-glow p-9">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="h-8 w-8"
                style={{ color: "var(--vkt-eyebrow)" }}
              >
                <path
                  d="M10 8c-2.5.8-4 2.7-4 5.5V17h5v-5H8.5c0-1.6.9-2.7 2.5-3.2zm9 0c-2.5.8-4 2.7-4 5.5V17h5v-5h-2.5c0-1.6.9-2.7 2.5-3.2z"
                  strokeLinejoin="round"
                />
              </svg>
              <p className="mt-5 text-[16.5px] leading-relaxed font-medium">
                Since our inception in 2008, our mission has been simple: to provide robust,
                reliable and innovative solutions that empower our clients to communicate
                effectively and operate securely.
              </p>
              <footer className="mt-6">
                <p className="font-semibold">Venkata Krishnam Naidu Vegi</p>
                <p className="text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
                  CEO &amp; Founder, VKT Services
                </p>
              </footer>
            </blockquote>
          </Reveal>
        </div>
      </section>

      {/* ============ CTA + FOOTER ============ */}
      <section id="contact" className="relative px-6 pt-16 pb-10">
        <Reveal className="mx-auto max-w-4xl">
          <div
            data-reveal
            className="glass glass-glow relative overflow-hidden p-10 text-center sm:p-14"
          >
            {/* red frequency arcs backdrop */}
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  "radial-gradient(ellipse 70% 90% at 50% 110%, rgba(176,30,36,0.35), transparent 60%)",
              }}
              aria-hidden="true"
            />
            <h2 className="relative text-3xl font-bold tracking-tight text-balance sm:text-4xl">
              Ready to get your team on the air?
            </h2>
            <p className="relative mt-4 text-[15.5px]" style={{ color: "var(--vkt-text-muted)" }}>
              Tell us about your site, your fleet or your project, and we'll design the right
              communication system around it.
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
              <ClientOnly
                fallback={
                  <a
                    href="tel:+919989106669"
                    className="rounded-full px-8 py-4 text-[15px] font-semibold text-white"
                    style={{ background: "var(--vkt-red)" }}
                  >
                    Start a conversation
                  </a>
                }
              >
                <Magnetic>
                  <a
                    href="tel:+919989106669"
                    className="inline-flex items-center gap-2 rounded-full px-8 py-4 text-[15px] font-semibold text-white transition-transform duration-150 active:scale-[0.94]"
                    style={{
                      background: "var(--vkt-red)",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                    >
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.6 2z" />
                    </svg>
                    +91 99891 06669
                  </a>
                </Magnetic>
              </ClientOnly>
              <a href="mailto:vktechn@gmail.com" className="link-draw text-[15px] font-semibold">
                vktechn@gmail.com
              </a>
            </div>
          </div>
        </Reveal>

        <footer
          className="mx-auto mt-16 max-w-6xl border-t pt-8 pb-4"
          style={{ borderColor: "var(--vkt-line)" }}
        >
          <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
            <div className="flex items-center gap-3">
              <img
                src="/assets/vkt-logo.png"
                alt=""
                width={30}
                height={30}
                className="h-[30px] w-[30px] object-contain"
              />
              <div>
                <p className="text-sm font-semibold tracking-[0.14em] uppercase">VKT Services</p>
                <p className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
                  Professional communication &amp; security solutions since 2008
                </p>
              </div>
            </div>
            <p
              className="max-w-xs text-[12px] leading-relaxed"
              style={{ color: "var(--vkt-text-faint)" }}
            >
              4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana 500026, India
            </p>
            <p className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
              © {new Date().getFullYear()} VKT Services. All rights reserved.
            </p>
          </div>
        </footer>
      </section>
    </div>
  );
}
