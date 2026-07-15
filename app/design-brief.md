# VKT Services — Design Brief

## Design read
Procurement leads and operations managers at industrial sites, security firms, and public agencies in India who need mission-critical communication gear; the register is calm technical authority with a signal of premium engineering.

## Concept spine
**"The site is a live signal."** Everything on the page behaves like a transmission: the hero logo draws itself and scans like a radar, a scroll-linked signal meter tracks progress, sections tune into view like channels locking on, and the pinned product section reads like a spec transmission decoding line by line.

## Delivery tier
`spectacle` — Lenis + GSAP scroll experience, pinned scrollytelling, parallax depth layers, custom cursor glow, magnetic CTAs, 3D-tilt glass cards.

## Locked palette
- Base dark: `#0A0A0B` (near-black), surface `#131315`
- Base light: `#F7F7F8`, surface `#FFFFFF`
- Brand red: `#B01E24` (accent in BOTH modes), hot variant `#E03A41` for glows
- Text: `#F5F5F6` on dark / `#111113` on light; muted at 60%
Defense: black-and-white instrument-panel neutrality makes the single red frequency read as the signal itself — exactly the concept spine. User-mandated brand colors (override of palette bans is user-explicit).

## Locked type
Inter (user-mandated) — display weights 600/700 tight-tracked for headlines, 400/450 for body. Tabular numerals for stats and the signal meter. No serif.

## Tier-1 technique
Pinned scrollytelling transmission (wow-catalog family: pinned scrub sequence): the flagship radio stays pinned center-stage while captions/channel data swap as the user scrolls — combined with a self-drawing radar hero (SVG ring draw + conic sweep) driven on load. Scroll is the tuner; the page is the receiver. Interactive, input-driven, not passive autoplay.

## Section plan (home)
1. Hero — radar-logo centerpiece, word-by-word headline rise, generated signal-tower plate behind glass. (family: centered monolith)
2. Trust band — Hytera / Motorola / Kenwood partner strip + "since 2008". (family: marquee strip)
3. Capabilities — 3 glass tilt-cards: Radios & Systems, Bodycams & Security, Install & Maintenance. (family: card triad)
4. Scrollytelling — pinned product, swapping channel captions (DMR / TETRA / Ad-Hoc / License-Free). (family: pinned split)
5. Stats — count-up numbers over parallax plate. (family: number wall)
6. About teaser — founder quote + atmospheric plate. (family: editorial split)
7. CTA + footer — contact frequency card. (family: full-bleed close)
Eyebrow budget: 3.

## Asset plan
- Hero background plate: generated (dark telecom tower, red signal arcs, no text) — Higgsfield gpt_image_2, 16:9.
- About/stats atmospheric plate: generated (dark control-room bokeh, red accents) — gpt_image_2.
- Product visuals: REAL product cutout PNGs from the company's existing catalog (HP788, PT310, E-Pole 200 etc.) — originals, not generated.
- Logo: real company logo PNG; transparent cutout via background removal; animated SVG ring + radar sweep layered over it.
- OG cover + favicon: generated via branding pipeline (neutral CTA text, no third-party branding).

## CTA inventory
- "Explore the catalog" (hero, primary): magnetic pill, red fill, compresses on press, signal-ping ripple.
- "Talk to us" (hero, secondary): glass ghost pill, specular top edge, magnetic.
- "Learn our story" (about): inline underline-draw link with arrow that tunes right.
- "Start a conversation" (footer CTA): large glass capsule, red glow ring on hover, compresses on press.

## Motion rules
prefers-reduced-motion: all scroll scrubs, parallax, tilt, magnetic and cursor effects gated off with static fallbacks. 60fps budget: transform/opacity only, will-change hints, no layout thrash.

