/* Draws a stored page's blocks using the site's EXISTING components.
 *
 * This is the piece that makes a browser-based editor safe. The editor never
 * produces markup, CSS or colour: it produces data, and this file decides how
 * each block is drawn. So anything built in /fullyeditmode automatically
 * inherits the glass material, the type scale, the theme variables and the
 * responsive rules - and a later design change updates every stored page at
 * once, with no stored content to migrate.
 *
 * Adding a block type is intentionally a code change. That is the trade: the
 * editor is powerful within a vocabulary someone chose, rather than a freeform
 * HTML box that can produce off-brand pages.
 */
import { Link } from "@tanstack/react-router";

import type { Block, Card } from "../../lib/site/schema";
import { HeroFilm } from "./hero-film";
import { ClientOnly } from "./motion";
import { Reveal, ScrollyChannels, type Channel } from "./scroll-effects";
import { useContent } from "../../lib/site/use-content";

/* The channel scrollytelling content. Still in code rather than in the block:
   each entry is bound to a specific product photograph, so it is closer to a
   fixture than to editable copy. Exposed as a BLOCK so the section can be moved
   or removed; its wording is edited through the content registry. */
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

function TrustBand({ brands }: { brands?: string[] }) {
  const eyebrow = useContent("home.trust.eyebrow");
  const list = brands?.length ? brands : ["HYTERA", "MOTOROLA SOLUTIONS", "KENWOOD"];
  return (
    <section className="relative px-6 py-14">
      <Reveal className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-12 gap-y-6">
        <p
          data-reveal
          className="w-full text-center font-mono text-[11px] tracking-[0.32em]"
          style={{ color: "var(--vkt-text-faint)" }}
        >
          {eyebrow}
        </p>
        {list.map((brand) => (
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
  );
}

/* Thin-stroke icons only, per the project's icon rule. Blocks reference these
 * by name so a stored page never carries raw SVG. */
const ICONS: Record<string, React.ReactNode> = {
  radio: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M10 2.5V1M14 2.5V1M10 6.5h4" />
      <circle cx="12" cy="14" r="3.2" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <path d="M12 3l7.5 3v5.5c0 4.7-3.2 8.1-7.5 9.5-4.3-1.4-7.5-4.8-7.5-9.5V6z" />
      <circle cx="12" cy="11" r="3" />
    </svg>
  ),
  wrench: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <path d="M14.5 6.5a4 4 0 0 0-5.6 4.7L3 17.1a2 2 0 1 0 2.8 2.8l5.9-5.9a4 4 0 0 0 4.7-5.6l-2.6 2.6-2.3-.7-.7-2.3z" />
    </svg>
  ),
  signal: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7">
      <path d="M4.5 12a7.5 7.5 0 0 1 15 0M8 12a4 4 0 0 1 8 0" />
      <circle cx="12" cy="12" r="1.4" />
      <path d="M12 13.4V21" />
    </svg>
  ),
};

/** Internal paths route through the SPA; anything else is a plain anchor. */
function Action({ href, label, primary }: { href: string; label: string; primary?: boolean }) {
  const cls = primary
    ? "inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-semibold text-white no-halo transition-transform duration-200 hover:scale-[1.03] active:scale-95"
    : "glass inline-flex items-center rounded-full px-6 py-3 text-[14px] font-semibold transition-transform duration-200 active:scale-95";
  const style = primary ? { background: "var(--vkt-red)" } : { borderRadius: 999 };
  if (href.startsWith("/")) {
    return (
      <Link to={href} className={cls} style={style}>
        {label}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} style={style} rel="noreferrer noopener" target="_blank">
      {label}
    </a>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-xs tracking-[0.3em]" style={{ color: "var(--vkt-eyebrow)" }}>
      {children}
    </p>
  );
}

function CardTile({ card }: { card: Card }) {
  return (
    <div className="glass h-full p-8">
      {card.icon && ICONS[card.icon] ? (
        <div style={{ color: "var(--vkt-eyebrow)" }}>{ICONS[card.icon]}</div>
      ) : null}
      <h3 className="mt-6 text-xl font-semibold">{card.title}</h3>
      <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
        {card.body}
      </p>
    </div>
  );
}

export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "hero":
      return (
        <section className="relative mx-auto max-w-6xl px-6 pt-24 pb-16 sm:pt-32">
          <Reveal>
            {block.eyebrow ? (
              <div data-reveal>
                <Eyebrow>{block.eyebrow}</Eyebrow>
              </div>
            ) : null}
            <h1 data-reveal className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
              {block.title}
            </h1>
            {block.body ? (
              <p data-reveal className="mt-5 max-w-2xl text-[16px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
                {block.body}
              </p>
            ) : null}
            {block.primaryLabel || block.secondaryLabel ? (
              <div data-reveal className="mt-8 flex flex-wrap items-center gap-3">
                {block.primaryLabel && block.primaryHref ? (
                  <Action href={block.primaryHref} label={block.primaryLabel} primary />
                ) : null}
                {block.secondaryLabel && block.secondaryHref ? (
                  <Action href={block.secondaryHref} label={block.secondaryLabel} />
                ) : null}
              </div>
            ) : null}
          </Reveal>
        </section>
      );

    case "heading":
      return (
        <section className="relative mx-auto max-w-6xl px-6 pt-16 pb-4">
          <Reveal>
            {block.eyebrow ? (
              <div data-reveal>
                <Eyebrow>{block.eyebrow}</Eyebrow>
              </div>
            ) : null}
            <h2 data-reveal className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
              {block.title}
            </h2>
            {block.body ? (
              <p data-reveal className="mt-4 max-w-2xl text-[15px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
                {block.body}
              </p>
            ) : null}
          </Reveal>
        </section>
      );

    case "richText":
      return (
        <section className="relative mx-auto max-w-3xl px-6 py-8">
          <Reveal>
            {/* Paragraph breaks only - stored content is never HTML, so a page
                cannot inject markup into the site. */}
            {block.body.split(/\n{2,}/).map((para, i) => (
              <p key={i} data-reveal className="mt-4 text-[15.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
                {para}
              </p>
            ))}
          </Reveal>
        </section>
      );

    case "cardGrid": {
      const cols = block.columns ?? 3;
      const grid =
        cols === 2 ? "md:grid-cols-2" : cols === 4 ? "md:grid-cols-2 lg:grid-cols-4" : "md:grid-cols-3";
      return (
        <section className="relative mx-auto max-w-6xl px-6 py-12">
          <Reveal className={`grid gap-6 ${grid}`} stagger={0.14}>
            {block.cards.map((c) => (
              <div data-reveal key={c.id}>
                <CardTile card={c} />
              </div>
            ))}
          </Reveal>
        </section>
      );
    }

    case "statStrip":
      return (
        <section className="relative mx-auto max-w-6xl px-6 py-12">
          <Reveal className="grid grid-cols-2 gap-6 md:grid-cols-4" stagger={0.1}>
            {block.stats.map((s) => (
              <div data-reveal key={s.id} className="glass p-6 text-center">
                <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{s.value}</p>
                <p className="mt-2 text-[13px]" style={{ color: "var(--vkt-text-muted)" }}>
                  {s.label}
                </p>
              </div>
            ))}
          </Reveal>
        </section>
      );

    case "cta":
      return (
        <section className="relative mx-auto max-w-4xl px-6 py-16">
          <Reveal className="glass flex flex-col items-start gap-5 p-9 sm:flex-row sm:items-center sm:justify-between">
            <div data-reveal>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{block.title}</h2>
              {block.body ? (
                <p className="mt-2 text-[14.5px]" style={{ color: "var(--vkt-text-muted)" }}>
                  {block.body}
                </p>
              ) : null}
            </div>
            <div data-reveal>
              <Action href={block.href} label={block.label} primary />
            </div>
          </Reveal>
        </section>
      );

    case "productGrid":
      /* Rendered as a link into the real catalog rather than a second copy of
         it: the catalog owns search, filters, compare and the detail modal, and
         duplicating that here would be a maintenance trap. */
      return (
        <section className="relative mx-auto max-w-4xl px-6 py-12">
          <Reveal className="glass flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
            <p data-reveal className="text-[15px]" style={{ color: "var(--vkt-text-muted)" }}>
              {block.category ? `Browse ${block.category} products` : "Browse the full catalog"}
            </p>
            <div data-reveal>
              <Action href="/products" label="Open the catalog" primary />
            </div>
          </Reveal>
        </section>
      );

    /* The bespoke sections. They render exactly the same component the
       hand-built pages use, so moving one into a stored page changes nothing
       about how it looks or behaves. */
    case "heroFilm":
      return (
        <ClientOnly
          fallback={
            <section className="relative flex min-h-[100svh] items-center justify-center px-6">
              <div className="hero-shot hero-shot--shot-hero absolute inset-0" aria-hidden="true" />
              <div className="hero-film-veil absolute inset-0" aria-hidden="true" />
            </section>
          }
        >
          <HeroFilm
            films={block.films}
            copyX={block.copyX}
            copyY={block.copyY}
            copyAlign={block.copyAlign}
          />
        </ClientOnly>
      );

    case "channels":
      return (
        <ClientOnly>
          <ScrollyChannels channels={CHANNELS} />
        </ClientOnly>
      );

    case "trustBand":
      return <TrustBand brands={block.brands} />;

    case "spacer": {
      const h = block.size === "lg" ? "h-32" : block.size === "sm" ? "h-8" : "h-16";
      return <div className={h} aria-hidden="true" />;
    }

    default:
      /* An unknown type means stored data is newer than this build. Render
         nothing rather than crashing the whole page. */
      return null;
  }
}

export function BlocksView({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b) => (
        <BlockView key={b.id} block={b} />
      ))}
    </>
  );
}
