# App layouts — reference images, not scaffolds

A `type: "app"` product must look and feel like a Higgsfield product. There are
NO prebuilt layout scaffolds — you compose each screen yourself from Quanta
components (for anything Quanta lacks, build your own small component from
Quanta primitives — never a third-party UI library). Start by picking the closest of the four
reference layouts below, then **actually VIEW its reference image** (open the
URL) and build faithfully from what you see — the description only tells you
which to open. If the user asks for a shape none of these cover, build it
custom with Quanta.

## The four reference layouts

| Layout | Reference image (VIEW it) | When to use |
| --- | --- | --- |
| **Simple app** | `https://static.higgsfield.ai/website-builder/layout-references/simple-app.png` | One-shot tool: form card left (headline, a few upload/input cards, one full-width lime Generate with credit cost + free-gens line), large result/preview right; optional "how it works" strip below. |
| **Preset app** | `https://static.higgsfield.ai/website-builder/layout-references/preset-app.png` | Pick-a-style-then-generate: a persistent left creation rail (selected preset + source upload + ratio + Generate) beside a grid of preset/template tiles, with Presets/History/How-it-works tabs + search. |
| **Complex app** | `https://static.higgsfield.ai/website-builder/layout-references/complex-app.png` | Single-asset editor with many controls: a dominant center work canvas (upload → result) beside a dense right controls sidebar with the costed Generate pinned at the bottom. |
| **Studio app** | `https://static.higgsfield.ai/website-builder/layout-references/studio-app.png` | Full workspace: projects-first left nav sidebar + a hero/home + a prompt composer (mode toggle, prompt, settings chips, lime GENERATE) + a generations/projects feed. Richest, for multi-project generation tools. |

## Rules

- Compose from Quanta components and `cn`. For anything Quanta lacks (date
  picker, calendar, table, …), build a small custom component from Quanta
  primitives + `q-` tokens in `app/src/components/` — never add a third-party
  UI library, never modify the vendored `@higgsfield/quanta`.
- Real copy in every state (empty, busy, error) — no placeholder tokens.
- Apps render inside Higgsfield: NEVER add an app header/top bar (no brand/logo
  row, no top nav) and never credits/balance or sign-out controls — the host
  chrome provides all of that. In-app navigation goes in a Quanta `Sidebar` or
  inline controls (tabs, step indicators); page titles are headings inside the
  content area.
- Permanently DARK: `data-theme="default-dark"` is pinned on `<html>` in
  `src/routes/__root.tsx`. Never add a theme toggle, a light mode, quanta's
  bootstrapScript/ThemeController, or `dark:`-conditional styling.
- Container width: `mx-auto w-full max-w-7xl` on the shell — except the studio
  layout, a full-bleed workspace (sidebar + edge-to-edge feed).
- Generation CTAs are Quanta Button `variant="marketingPrimary"` (a Loader
  `size="xs" color="neutral"` while busy) and ALWAYS show the credit cost
  inside the button as `{label} {sparkles icon} {credits}` — the sparkle is the
  branded soft-sparkles asset
  (`import Sparkles from "@/assets/icon-sparkles-soft.svg?react"`, 14px) and the
  credits number inherits the button label's font. Variant reality check (names
  do NOT match the colors): `primary` = flat LIME, `secondary` = solid WHITE,
  `tertiary` = dark white/10 glass, `ghost` = transparent. Ordinary actions and
  navigation use the dark `tertiary`/`ghost`; `secondary` (white) only where the
  real product uses a white button; flat lime `primary` is almost never right.
- Icons are Google Material Symbols (outlined, weight 400), imported per icon:
  `import Star from "@material-symbols/svg-400/outlined/star_shine.svg?react"`
  — one icon family everywhere; `-fill` variants only for very small glyphs.
- Generation feeds: result cards composed from quanta `Media`/`Card` inside a
  Quanta `Grid` with `cols="auto-fit"` — resize `minColWidth` rather than adding
  breakpoint class ladders (studio-style feeds can use CSS-columns masonry).
  Helpers in `src/lib/higgsfield-generation-results.ts` map a Generation to its
  preview media. Prompt composer / mode switcher: build from Quanta primitives
  (glass card + chips row + tall marketingPrimary GENERATE) — see the studio
  reference image and `references/app-layouts.md` in the skill for the anatomy.

## Wiring the data (fnf-react)

From `app/packages/fnf-react/ai/AGENTS.md`:

- Submit prompts/runs with `useGenerationRun(jobClient, { scopeKey })`; map its
  status to a `busy`/`generating` prop.
- Read feeds with `jobsFeedQueryOptions` + `flattenFeedPages`; poll one job with
  `generationQueryOptions`; read credit prices with `costQueryOptions`.
- After a run resolves, call `prependGenerations` so fresh work appears at the
  top of the grid; upload files with `useAttachments` and pass refs to
  `run.start`.
