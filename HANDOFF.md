# VKT Services Website — Handoff

This file is for a fresh Claude Code session picking up this project with no prior conversation memory. Read this fully before touching anything. There is also a persistent auto-memory system for this project directory (separate from this repo) that a Claude session may already have access to — this file is the authoritative, explicit handoff regardless.

## Latest session update (2026-07-15)

- **Liquid glass EVERYWHERE (user follow-up): DONE, awaiting user sign-off.** `.glass` material reworked (blur 24px→6px + saturate 1.7, translucent tints, chromatic rim on every element) and the backdrop-filter lens now covers: nav bar, phone tab bar, pill, sticky filter panel, product detail modal, compare overlay, chat panel. Lens map generalized to rounded rects (SDF; radius auto-read from border-radius). `useGlassBarLens` uses a **callback ref** — required for late-mounting panels (modals/chat). Pill re-tinted (red 0.30 + red edge line, softer whites) so it doesn't read as a hollow white ring over light backdrops (user's screenshot complaint). Verified both themes: cards visibly refract through the bar + filter panel.
- **⛔ The user wants a reusable "liquid glass" prompt for ANOTHER project (Codex), but ONLY after they personally confirm this site's implementation is right. A draft exists at `C:\Users\deeks\Downloads\liquid-glass-prompt.md` — do NOT hand it over / mention it as final until the user says the site looks right.**

- **Liquid-glass lens on the tab pill (user's #1 visual ask — judge on real hardware).** The user's iOS reference video shows the selected pill as a glass capsule that REFRACTS the label under it (middle slightly magnified, letters bend/smear at the rim, rainbow fringe at the edge). Implementation: `liquid-lens.tsx` builds a capsule lens-profile displacement map on a canvas (gentle inward pull in the interior = magnification; sweep to outward across a THIN rim band = 18% of pill height; strictly neutral outside), and the pill in `gliding-tabs.tsx` carries `backdrop-filter: url(#map) saturate(1.15) brightness(1.04)` painted ABOVE the links (z-20, pointer-events-none). Knobs: `strength` (24), `dispersion` (6), `magnify` (0.12), rim fraction (0.18).
  - **✅ PROVEN FACT (no longer a guess): Chromium renders SVG filters in `backdrop-filter`.** Test that settled it: crank a live bar's `feDisplacementMap` scale to 90 and screenshot — the page heading passing behind the bar visibly shatters. If it were ignored, nothing would change. So the effect is real. The REAL trap earlier: `blur()` BEFORE `url()` displaces an already-blurred backdrop → invisible; put `url()` first. Safari/Firefox don't support it → keep the plain blur (guarded by `CSS.supports`).
  - **Whole-bar refraction (the user's follow-up ask — done):** `useGlassBarLens()` in `liquid-lens.tsx` puts the same lens on the ENTIRE nav bar + phone tab bar, not just the pill. It measures the bar, builds a wide-capsule map, and sets `backdrop-filter: url(#map) saturate() brightness() blur(2px)`. Wired in `nav.tsx` + `mobile-tab-bar.tsx`. Uses the cheap single-displacement path (chromatic off). Tuned strength 28 / blur 2; verified refraction over the page heading in BOTH themes via screenshot. Note: refraction is only visible where there's CONTENT behind the bar — over empty dark areas (top of page) it correctly looks like plain blur, which is physically right, not a bug.
  - **⚠ Perf unmeasured in-pane** (rAF throttled to 0 here). Full-width backdrop refraction re-rasterises on every scroll frame — watch it on low-end hardware; if heavy, lower `strength`, raise `blur`, or gate the bar lens to desktop only.
  - **⚠ A wide rim band (38%) mangles the whole label** — first cut looked garbled. Keep the rim thin and the middle clean like the video.
  - **⚠ This browser pane CANNOT verify animation or visuals:** rAF is throttled to 0 (spring never ticks — the pill only moves via the primed-snap path), and `computer screenshot` times out. **Verification technique that works:** clone the live `<filter>` markup into an SVG string, rasterise via `<img src=data:svg>` → canvas → `getImageData`, and measure changed pixels / channel-split pixels. Numbers from the shipped tune: mid-capsule 17% shifted (magnification), rim bend present, 418 chromatic-fringe pixels.
  - The desktop `<Nav>` was HOISTED TO THE ROOT (`__root.tsx`) — it used to render per-route (directly and via `PageShell`), which remounted the pill every navigation so it could never glide. Same reasoning as `MobileTabBar`. Do not move it back.

- **The project is now version-controlled on GitHub.** The full `app/` (696 files) was committed — it had never been in git before; the repo only tracked a dead legacy root-level SPA. Pushed to a **new private repo `github.com/deekshitvegi/vkt-services-website`** (remote `origin`). The old static Pages repo remote was renamed `pages-legacy` and left untouched. Commit going forward is normal; push to `origin`.
- **Product comparison feature: DONE and verified**, then **redesigned per user feedback** (see `app/src/components/vkt/product-compare.tsx` + wiring in `products-catalog.tsx`). The first version used a floating bottom tray; the user said it looked bad and that on mobile you couldn't see the selected products (it fought the phone tab bar + chat FAB). **Replaced with `CompareStrip`** — a strip inside the sticky filter bar that shows every picked product as a visible, removable thumbnail (+ empty slots + Compare button). The overlay (sticky header/label column, unioned datasheet specs, honest "—") now also has a **"Show differences only" toggle**. Verified mobile, dark + light. `CompareTray` is gone; don't reintroduce a bottom bar.
- **Confidence-index requirement (NEW hard rule from user):** every datasheet the site serves must be 100% accurate for that exact product AND print a confidence footer. `app/scripts/stamp-confidence.py` stamps a slim bottom-of-every-page band: "Confidence index: 100% · Official <brand> datasheet, sourced & verified by VKT Services". Only stamp a PDF you have actually verified is the correct current datasheet. **Run this on every researched PDF going forward.** The 4 added this session are stamped; the earlier researched ones (hp708/hp608/hm788/r7/tlk100) are NOT yet stamped and should be visually verified + stamped.
- **Real datasheets: 34 of 140 done** (was 22). Added: Motorola R2, XiR P6600i/P6620i, Kenwood NX-1200, Hytera BP5 series (BP518/BP568 + LF/UL913 variants), Hytera HP5 series (HP508/HP568 + variants). **Every served datasheet is now stamped 100%** — including the company's own original brochures (HP788/HP688/HM788/HR1068/PNC380), which were previously served with NO footer; those are stamped **at source** (`REPO_ROOT/brochures/`) so the stamp survives `gen-products` re-copying.
- **⚠ Verification caught a real error:** `researched/hytera-hp708.pdf` contained the **HP78X** brochure, but HP708 is an **HP70X**-series radio — it was serving the wrong product's datasheet. Replaced with the official HP70X brochure. Lesson: always render + read the cover AND the spec-table model columns before stamping.
- **✅ BROCHURES ARE FINISHED — 140/140, ZERO fabricated datasheets (audited 2026-08-09).**
  | State | Count | Meaning |
  |---|---|---|
  | **Real verified datasheet** | **83** | Every page carries the 100% confidence stamp. 60 researched PDFs, none unstamped, none missing, none untracked. |
  | **Real info, no brochure** | **57** | Hand-written or manufacturer-transcribed detail + "Brochure available on request". |
  | Fabricated | **0** | All 140 fabricated PDFs deleted from disk; nothing references them. |
  - Three data files supply the non-datasheet detail, and `gen-products.mjs` reads their slugs and **refuses to hand any of them a generated brochure** (so the two can never drift): `products.generic.ts` (category items), `products.sourced-specs.ts` (maker publishes a spec table but no PDF — Skyfone S-570/S-580, transcribed verbatim with source URLs), `products.no-datasheet.ts` (the 29 where no datasheet can exist).
  - **Hard rule for all three: describe what the product DOES and what VKT supplies; NEVER invent a figure.** Where a manufacturer's own page states a number it is quoted and attributed to them; otherwise the copy says VKT confirms it on quote. **This is the finished state — do not "fix" it by adding a brochure.**
  - If a real datasheet later surfaces for one of these, move it OUT of the info file into `/brochures/researched` with the 100% stamp.
- **What still needs the USER (quality upside, not a gap):** real datasheets would still be *better* than info for ~29 of them — the Hytera TETRA/PoC infrastructure and DS-6250S/E-series are downloadable from a **Hytera partner account**; the regional license-free brands (Skyfone, Kanwee, Airmob, Access, Aspera SFR-2500/VM-81, IU-20SR) need **supplier PDFs**. Also still open: which real models **HM658 / MD658 / HR658** map to (Hytera has no "658" in those lines), and the **Kenwood TK-2000 LF** contradiction (TK-2000 is a licensed VHF radio). Catalog says "Kenwee"; the brand appears to be **"Kanwee"**.
- **3D previews: 9 → 35 products.** `MODEL_3D` in `products.ts` holds 17 base GLBs; **-lf / -ul913 / -is variants inherit their base model's geometry** (identical chassis; same inheritance gen-products.mjs does for datasheets), which is what takes 17 → 35. All labelled `model3dApprox`.
  - **Quality bar applied — box-form products were generated and then DELETED, not shipped:** HR1068 + SLR5300 (rack repeaters) and HM658 + MD658 (mobile radios) reconstruct from a single front-on photo as a flat featureless slab (measured depth 0.18 vs 1.90 width) or a lumpy blob. That is the "bulky/wrong" result the user rejected before, and a bad preview is worse than none. **Don't retry these without real side/back photos for `multi_image_to_3d`.**
  - **How to QA a GLB offline** (the preview pane can't screenshot `<model-viewer>`): `python -m pip install trimesh`, load the GLB, compare `sorted(extents)[2]/sorted(extents)[0]` against a known-good handheld (R7 = 5.85; good handhelds land 5.2–6.9), and rasterise a front silhouette from the vertices — a real radio shows antenna, display recess and control knob.
  - Brochure renders are NOT a usable second angle: checked, they are front views only, and one "BP5 series" render is actually the **BP518**, a different model from the BP568.

- **🚫 REJECTIONS MADE TO PROTECT THE 100% RULE — do NOT undo these:** HP71XEx **IIC** sheet for the **IIA** product (wrong ATEX gas group — safety-critical); archived **HyTalk** brochure for HyTalk **Pro/Lite** (documents Hosted/MC/Server); **E-Pole 100** brochure for **E-pole200**; **DEM 5.2** platform brochure for **SmartDEMS** (different cloud product); image-only **imesh** solution brochure for E-mesh580P (doesn't name the model); any MD655/HM655 sheet for the "-658" models. Plus, on the 3D side: four box-form GLBs deleted rather than shipped (see 3D section), and reseller-sourced specs not used where the manufacturer publishes none.
- **⚠ THE "-658" FAMILY IS A NAMING TRAP — needs user confirmation, do NOT guess a datasheet.** The catalog lists **Hytera HM658, MD658, HR658**, but Hytera's global lineup has no "658" in these lines: mobiles are MD655/MD655G/MD625/MD652i, the HM range is HM655/HM685, repeaters are HR652/HR655. Stamping an HM655/MD655 sheet as "…658" would violate the 100% rule. Almost certainly India-market relabels or typos for the 655 models. **Ask the user which real model each maps to.** Same root cause as the earlier HP708-vs-HP78X catch.
- **Datasheets added 2026-07-18 (48 → 83).** Hytera: PT310+PT350, DS-6210, DS-6211, DS-6310 ×2, S1 mini, S1 Pro, DIB-R5 Advanced/Compact/Outdoor, ACCESSNET-T IP SMART, HP71XEx IIA, HP79XEx IIC, E-pack200 (Wayback), DS-9300 BDA (Wayback), Smart Dispatch Plus, Digital Evidence Management, Analog + Digital IP Site Connect, XPT Single + Multi-site. Motorola: CAP Plus, Linked CAP Plus, IPSC (all from motorolasolutions.com). Kenwood: TKR-D710, NX-32 Series, TK-3501 LF. Aspera: V9, V7, AD-90, VISTA, VICTOR (manufacturer site). Access: P9. **Lesson learned: I twice wrote off whole groups ("architectures, not products"; "obscure brands have no docs") that turned out to have real official documentation. Check the vendor's own site before declaring something impossible.**
- **🔑 BIGGEST SOURCING UNLOCK — Wayback CDX enumeration.** `hytera-europe.com` hosts a huge official brochure library and is **unreachable directly**, but it is well archived. Enumerate it instead of guessing filenames:
  `curl "http://web.archive.org/cdx/search/cdx?url=hytera-europe.com/media/*&output=text&fl=original&collapse=urlkey&limit=600" | grep -i '\.pdf$'`
  That lists PT590, S1-Pro, S1-mini, E-Pole200, HM6-Series, HP715Ex/HP795Ex, DIB-R5outdoor, DEM5.2, VM580D/VM780, HP5/HP6/HP78X, BD/PD series, the DMR trunking cube, battery specs, etc. Then fetch a specific snapshot.
  **⚠ Wayback truncation gotcha:** plain `web.archive.org/web/2023/<url>` often truncates at **exactly 1 MiB** (or returns the archive's own landing page) → the PDF opens with `page_count == 0`. Fix: get the real timestamp from CDX (`fl=timestamp,length`, pick the largest length) and fetch `web.archive.org/web/<timestamp>id_/<url>`. **Always assert `page_count > 0` and grep the model number before trusting a download.**
- **🔑 Oversized-brochure fix — rasterise.** Some official PDFs are absurdly large (MT680 Plus **47.5 MB**, PT590 **15 MB**) because of vector/orphan bloat, not images. `save(garbage=4, deflate=True, clean=True)` only got MT680 to 33MB. **Rasterising each page at 150dpi → JPEG q82 gives 1.2MB / 1.8MB with no visible loss** and keeps every spec table legible (Hytera brochures have no text layer anyway). Use this for anything over ~8MB.
- **⚠ NEAR-MISS TRAPS the 100% rule caught — always verify the exact model string:**
  - `hytera-hp708.pdf` contained the **HP78X** brochure; HP708 is **HP70X**. Fixed.
  - Searching "PNC550 brochure" surfaces Hytera's **PDC550** brochure first — a *different product*.
  - The **HM6-Series** brochure covers **HM655 / HM685 only — NOT our "HM658"**. Rejected; HM658 is still on the fallback. (Our catalog also lists MD658 — worth asking the user to confirm these model names against what they actually sell.)
  - `E-pack-200-promotional-flyer.pdf` is a **sales promo with prices**, not a datasheet — don't ship it.
- **⚠ Catalog lists EOL/discontinued products**: Motorola **TLK 100** (superseded by TLK 110), Hytera **PT790Ex** (superseded by PT890Ex — we now have both), Hytera **PNC550** (EOL per Hytera EU). Worth raising with the user.
- **Datasheet count: 55 of 140** (session started at 22). Added this session: Motorola R2, XiR P6600i/P6620i, XiR M3688, XiR M8668i, SLR5300; Kenwood NX-1200, NX-3220, NX-1800; Hytera BP5 series (BP518/BP568 +variants), HP5 series (HP508/HP568 +variants), PT5 TETRA series (PT580H Plus +UL913, PT560H). All stamped 100%.
- **Sourcing playbook (learned the hard way — use this):**
  1. **Motorola docs**: modern DAM path `motorolasolutions.com/content/dam/msi/docs/products/...` works directly. **Older/moved paths 302-loop then 403** — use the **Wayback Machine**: `https://web.archive.org/web/2021/<original-url>` (worked for XiR M3688 and SLR5300). Beware: some Wayback fetches truncate at exactly 1 MiB or return the archive's own landing page — always verify `page_count > 0` and grep the model number. `mymototrbo.com/pdf/...` is another good Motorola mirror (got XiR M8600i there).
  2. **Kenwood**: never guess filenames. Pull real paths from the download centre (`comms.kenwood.com/en/support/download/index.php`) → `comms.kenwood.com/common/pdf/download/<NX3K_HT_K_3220_SSi.pdf>` style. `HT`=handheld, `MT`=mobile. TKR-D710 / TK-2000 / TK-3501 are NOT in the download centre (too old).
  3. **Hytera**: series brochures at `hytera.com/iwov-resources/hytera/02_products/9_documents/en_global/en_<series>_..._brochure.pdf` (hp6_series, hp70x, hp78x, hm78x; BP5 + PT5 use different casing). **Everything else is gated behind their Download Center — their product pages carry NO pdf links** and guessed filenames 404. `hytera-europe.com` is unreachable; distributor mirrors (skymobilecorp) work.
  4. **Always verify before stamping**: Hytera brochures have NO text layer → render the cover + spec page and *read* them. Motorola/Kenwood have text layers → grep the model number.
- **Not achievable at 100%**: "Kenwood NX-32 Series" is a family entry (its photo shows three different variants spanning two spec sheets) — no single datasheet covers it; left on the honest fallback deliberately.
- **Datasheet sourcing that works:** Hytera series brochures at `hytera.com/iwov-resources/hytera/02_products/9_documents/en_global/en_<series>_professional_dmr_portable_radio_brochure.pdf` — confirmed for `hp6_series`, `hp70x`, `hp78x`, `hm78x`; BP5 at `EN_BP5%20Series_Business%20Two-way%20Radio_Brochure_Mobile.pdf`. `hytera-europe.com` is UNREACHABLE from here; HP5 series came from a distributor mirror (skymobilecorp). One series brochure covers many products because `-lf`/`-ul913` variants inherit the base slug's sheet.
- **3D previews — method PROVEN; first new model (Motorola R2) DONE.** Approved set of 8: Motorola R2 ✅, Hytera HP688, HP608, HP508, Kenwood NX-32 Series, Hytera PT890Ex, Hytera MD658, Hytera PT590. User also wants **all 8 existing models redone** from multi-angle photos for accuracy (accuracy > everything), and PNC380/TLK 100 fixed. **Working pipeline (R2 example):** find the manufacturer's official multi-angle image set (Motorola's are at `motorolasolutions.com/content/dam/msi/images/products/.../r7-series/nile-*.png` — front/side1/back/frt-34-rt/rear-34; "nile" = R2 codename), verify each is the EXACT product by eye, `media_import_url` each (returns media_id), then `generate_3d` with `model:multi_image_to_3d`, `medias:[{value:media_id,role:"image"}]`, **`should_texture:true`** (else grey mesh). Cost ~20 credits. Poll `job_display` until `status:completed` → `results.rawUrl` is the GLB → curl to `public/assets/products/models/<slug>.glb` → add `model3d` + `model3dApprox:true` to the OVERRIDES entry in `products.ts`. NOTE: the generator can only ingest public https image URLs (not chat attachments / local files). Constraint: `media_upload_widget` is Apps-UI only.
- **Over-cropped product images FIXED.** The rembg "clean" cutouts destroyed several products (Receiver Multicoupler lost its panel; DIB-R5 Outdoor was a ~600-byte empty PNG = the user's "2 dots"; Chargers/Earphones over-cropped). `gen-products.mjs` `findCleanImage()` now skips a curated `FORCE_ORIGINAL_IMAGE` set + any <3KB broken cutout → falls back to the original photo (real, on white). PT580H kept on clean (its original has a floor reflection). User will flag more over-cropped ones to add to the set.
- **Responsiveness verified** — no horizontal overflow at 320/375/768/1280/1440; the compare feature adapts at every size. Site was already mobile-first; nothing broken found.
- **4 software products now have images (DONE).** HyTalk Pro/Lite show Hytera's official HyTalk dispatcher montages; DEM/SmartDEMS show the Hytera DEM console. Wired via `image` overrides in `products.ts`. Added a **"Reference image" label** in `ProductStage` for any `isAutoGenerated` product (rule 3) — this also now labels the researched-photo products (PNC380, PNC550, TLK100, VM780, VM580D).
- **Branch + PR flow adopted** (user asked). New work goes on a branch; **PR #1** (`feature/3d-models-platform-media` → main): https://github.com/deekshitvegi/vkt-services-website/pull/1 . The R2 3D + earlier fixes are already on `main`.
- **⚠ 3D — the real blocker is SOURCE PHOTOS, not tooling. Investigated conclusively:**
  - **Motorola publishes full multi-angle sets** → this is why R2 and R7 both came out accurate. R7's set is at `.../portable-radios/r7-series/mototrbo_r7_<fkp|nkp>_<front|3_4_left|3_4_right>_render.png` + `mototrbo_r7_slim_battery_back_render.png` (note: our R7 is the **FKP/full-keypad** variant; R2's codename is `nile`). The R7 page is `mototrbo-r7-**series**.html` — the non-series URLs 404.
  - **Motorola TLK 100 is DISCONTINUED** (page moved under `/discontinued/`, superseded by TLK 110) and has no multi-angle set. Worth telling the user the catalog lists a discontinued product.
  - **Hytera publishes exactly ONE image per product** — verified three ways: their CDN 500s on every other filename pattern, their product pages carry a single `en_<MODEL>_main.png`, and their brochures (PNC380, HP70X) contain only ONE product render plus lifestyle/accessory artwork.
  - **Kenwood likewise publishes one image** per product page.
  - ⇒ Accurate multi-angle 3D is **not possible from public sources** for the Hytera/Kenwood models. A single-photo model reproduces the bulky look the user explicitly rejected, so do NOT burn credits on those.
  - **The unlock / the way forward:** `media_upload` returns **presigned S3 URLs you can PUT bytes to yourself** from Bash, then call `media_confirm` → a media_id usable in `generate_3d`. So local images DO work (the "public URL only" limit is gone). **VKT stocks these radios physically** — 3-4 phone photos per product (front/side/back/angled, plain background) is all that's needed for an accurate model. That is the practical path for the remaining ~13.
- **3D batch — IN PROGRESS on the branch.** Done accurately: **Motorola R2** (4 angles), **Motorola R7** (4 angles, rebuilt from the earlier single-photo model). User approved doing ALL: the new 8, the 2 bulky (PNC380/TLK 100), and re-doing the 8 existing, always from as many verified angles as possible. Sourcing note: **Motorola's DAM has full multi-angle sets** (the R2 `nile-*` pattern) — reliable. **Hytera's own site shows only ONE main image per product**, so multi-angle for Hytera radios must come from retailer galleries (Shopify `cdn.shopify.com`, e.g. atlanticradiocorp/surplusradios) — verify each is the EXACT model (watch PNC380 vs PNC380S). If only one good photo exists, `image_to_3d` (single) is the fallback but gives the bulky look; prefer waiting for multi-angle. ~20 credits/model.

## 1. Original goal

Build a premium marketing + product-catalog website for **VKT Services**, a Secunderabad (Telangana, India) two-way-radio / communications company owned by the user's father, in business since 2008. The user is non-technical-by-trade but hands-on and detail-oriented about visual/UX quality; they review everything visually and give direct, specific feedback.

**Company facts (verbatim, do not alter):**
- Founder & CEO: **Venkata Krishnam Naidu Vegi**
- Stats: **18+ years, 500+ clients, 1000+ projects, 50+ certified professionals**
- Phone: **+91 99891 06669**, Email: **vktechn@gmail.com**
- Address: **4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana 500026, India**
- Authorized Hytera partner; also sells Motorola Solutions and Kenwood gear.

**Design language (established, do not deviate without the user asking):**
- Apple "Liquid Glass" material (`.glass`, `.glass-strong`, `.glass-glow`, `.glass-ios` classes; CSS vars `--vkt-*`)
- Dark theme is default (`#0A0A0B`), full light theme also supported and must work everywhere
- Brand red `#B01E24` (hot variant `#E03A41`)
- Font: Inter. Thin-stroke SVG icons only. **No emoji. No em-dashes.**
- 60fps animations, transform/opacity only, `prefers-reduced-motion` respected
- Mobile-first, fully responsive

## 2. Every hard rule the user has stated (non-negotiable)

1. **Never credit any AI anywhere** — no "Claude", no AI co-author trailers, no "generated with X" lines, in commits, code comments, README, or UI text.
2. **No third-party platform branding anywhere on the site** — this includes never mentioning "Higgsfield" (the 3D-generation tool used internally) or any other tool. VKT is the only brand that appears.
3. Everything goes into a **brand-new GitHub repo under the user's own identity** (not yet created — see Incomplete Work).
4. **Real product images must be REAL photos**, never AI-generated look-alikes. Any researched/non-original media (auto-fetched photo, AI-generated 3D model, compiled brochure) must be flagged `isAutoGenerated: true` in data and visually labeled in the UI.
5. Secrets (`GEMINI_API_KEY`, `ADMIN_PASSWORD`, and now `GOOGLE_CSE_KEY`/`GOOGLE_CSE_ID`) live **only** in gitignored `app/.env.local` — never hardcoded, never committed. The admin login bypass (`ADMIN_DEV_NO_AUTH`) must be verified dead in production builds (it is — see Tests Run).
6. The user explicitly rejected: animated tab-bar indicators (tried a sliding pill AND an Apple glass-lens morph — both rejected, now a static red tint), an adjustable glass-transparency slider (removed, tint is fixed), a dark stats panel on light background ("black on white" — now theme-aware glass cards), a busy hero with a large radar emblem (removed), AI/Gemini-watermarked stock imagery (patched out), a product-led/3D-first home hero (kept 3D on product pages only, home hero is the "Split" layout — text left / tower photo right).

## 3. Every requirement the user has stated, in the order raised

1. Phase 1: Products catalog (search, filter by category/subcategory, detail view with specs/FAQ/highlights/accessories, brochure).
2. Phase 2: Data model + storage so products can be edited without redeploying code.
3. Phase 3: Solutions / Support / About / Contact pages, same design language, dual-theme.
4. Phase 4: Admin panel — password-gated, full CRUD on products, image/PDF upload, editable categories, soft-delete Trash with 30-day recovery.
5. Phase 5: Gemini-powered chatbot on the site (needs a real API key from the user, currently a placeholder).
6. Phase 6: Auto-research to fill in missing product photos/specs/brochures for items that had none.
7. For products missing real info: **"search online and get pictures for them and also search online and make those brochures too (do research make correct ones they have to be 100% true)."** This is the standard the brochure work must hit — the user does not want approximate/fabricated data.
8. Interactive 3D models on product pages ("is it difficult to add or are they even available or can we make one?") — approved using Higgsfield/Meshy image-to-3D generation, with the explicit instruction to tell the user before using it, and to never show that tool's name anywhere on the site. 3D previews must be labeled as approximate.
9. Admin usability: readable form fields (were low-contrast), ability to add new categories (not just pick from a fixed list), a Trash with 30-day auto-purge instead of hard delete.
10. AI auto-fill in admin: Gemini should be able to draft text (description/specs/FAQ) for a product, and separately, real product photos should be fetched via a **Google Custom Search image search** (explicitly: "I want google gemini to browse the image and add it into auto fill... I'm sure google gemini has a search library too" — clarified to mean Google Custom Search JSON API, not AI-generated images).
11. Home hero went through several rounds: busy/radar version rejected → "Split" layout (text left, tower right, fade for legibility) approved and is now final — **do not change the home hero again**.
12. 3D product previews needed a way to be spotted at a glance in the catalog grid ("can we add a small icon so it'll be easy to know which one has 3D") — done, see Completed Work.
13. Brochure "Preview" button was actually downloading instead of previewing in-browser — user caught this as a bug, now fixed with an in-page PDF viewer.
14. Product images: some were bad, uncropped cutouts with visible black rectangle backgrounds (e.g. Hytera HP71XEx IIA) — user caught this from a screenshot, now fixed for the reported instances (11 images re-cut) but the user has not re-audited the full catalog since.
15. 3D model quality: PNC550's 3D model baked in a **glossy reflection** from its source photo (user caught this), and PNC380 / Motorola TLK 100 looked "too bulky/fat" compared to the real device (user caught this). PNC550 was regenerated from a reflection-free source image and looks correct now. PNC380/TLK100 were re-rolled with `symmetry_mode:"on"` — **this was later shown to be the wrong fix** (symmetry addresses left-right mirroring, not front-to-back bulk, and radios are NOT actually symmetric — the PTT/side keys are one-sided). The user has not yet confirmed whether the re-rolled PNC380/TLK100 look acceptable. See Known Issues.
16. Brochures: the user asked directly whether the 131 auto-generated brochures are "factually true." Answer given: nothing in them is fabricated (they only print catalog data + a "verify with VKT" disclaimer), but only 12 of those 131 are backed by real, researched spec numbers — the other 119 are generic one-pagers with no model-specific data. The user's standard ("100% true") is not met by those 119.
17. User then asked: **"why isn't all 140 possible? You can take your time and do it slowly, I don't mind."** This is a direct correction of an earlier overly-pessimistic claim by the assistant that fetching real datasheets for all 140 products "isn't possible." The user has explicitly authorized a slow, thorough, product-by-product real-datasheet fetch for the entire catalog. **This is the standing instruction for the brochure work — do not settle for "close enough" or re-introduce the claim that full coverage is impossible without re-litigating it.**
18. New, not-yet-started requirement: **add a product comparison feature to the Products page**, styled like Best Buy's compare tool — select multiple products, view them side-by-side in a clean UI. No further detail was given; this needs UX judgment (how products get added to the comparison, how many at once, what fields are compared) and is a good candidate for a quick design check-in with the user before or during implementation.
19. Deployment: the **user will self-host on Hostinger** — do not build deployment infrastructure or push to GitHub Pages. When the user is ready, ask which Hostinger plan (static/shared vs Node.js app hosting) before producing a build, since this is an SSR TanStack Start app and the currently-connected git remote (`github.com/deekshitvegi/deekshitvegi.github.io`) is a static-only Pages repo that cannot run it.
20. The user asked to create this HANDOFF.md and update CLAUDE.md with permanent rules, and said explicitly not to implement anything else in this turn.

## 4. Completed work (verified)

All of the following has been typechecked (`tsc --noEmit` clean) and production-built (`vite build` exit 0) after each change, and most has been visually verified in the browser preview.

- **Home page**: Split hero (text left, tower photo right, red-brand CTAs, WordRise headline animation), tower scroll-film section, trust band, capabilities grid, scrollytelling "channels" section, theme-aware stat strip, about teaser. Confirmed working on desktop (~1261px) and mobile (~375px) with no overflow or cut-off issues.
- **Products catalog** (`app/src/components/vkt/products-catalog.tsx`, `app/src/routes/products.tsx`): search, category tabs (now dynamically derived from live data, not a hardcoded list), subcategory chips, glass tilt cards, full detail modal (description, highlights, specs, accessories, FAQ, related products, brochure actions, enquire-by-email link). Uses `SmoothScrollBox` for a scoped Lenis smooth-scroll inside the modal.
- **3D product previews**: 8 flagship products have an interactive, spinnable 3D model (Google `<model-viewer>`, lazy-loaded client-only): Hytera HP788, HP708, PT580H Plus, PNC380, PNC550; Motorola R7, TLK 100; Kenwood NX-1200. Generated via Higgsfield MCP `image_to_3d` (Meshy backend), `should_texture:true` (full color), each flagged `model3dApprox:true` and labeled "3D preview · approximate" in the UI. Files live at `app/public/assets/products/models/*.glb` (~5-7MB each). A Photo/3D toggle appears on any product with a model. **Never mention Higgsfield/Meshy anywhere in the codebase's user-facing text or comments — internal code comments referencing it for maintainers are fine, but nothing user-visible.**
- **3D badge on catalog cards**: a small glass "3D" pill (top-right of the card image) appears on any product with a model, alongside a "PDF" pill for any product with a brochure.
- **Solutions / Support / About / Contact pages**: built on a shared `page-shell.tsx`, real (non-AI, non-watermarked) photography, dual-theme, Contact page is a mailto-compose form (no backend).
- **Navigation**: phones and tablets (below `lg`) get a floating liquid-glass bottom tab bar (6 tabs, static red-tint active state, no animation) rendered once in `__root.tsx` so it persists across routes; `lg`+ gets top nav links. No hamburger menu anywhere (removed after user disliked it at tablet size).
- **Admin panel** (`app/src/routes/admin.tsx` + `app/src/routes/api/admin/*` + `app/src/lib/admin/*`):
  - Password login via `ADMIN_PASSWORD` env var, HMAC-signed cookie session, dev-only no-auth bypass (`ADMIN_DEV_NO_AUTH=true` in `.env.local`) verified to compile to `return false` (dead-code-eliminated) in production builds.
  - Full product CRUD, image/PDF upload (15MB cap, type-checked), spec-group editor.
  - **Editable categories**: the category field is now a free-text combobox (datalist) — typing a name that doesn't exist creates a new category, which then appears as a live tab in both the admin filter and the public catalog. Verified end-to-end (created a test "Drones & Aerial" category, confirmed it appeared, then cleaned it up).
  - **Trash with 30-day recovery**: delete now soft-deletes (moves to Trash, shows days remaining, Restore or Delete Forever), with a server-side sweep that auto-purges anything past 30 days. Verified end-to-end via the live API (delete → appears in Trash with "30 days left" → restore → reappears in the catalog).
  - **AI auto-fill (built, needs the user's Gemini key + Google keys to actually run)**: an "Auto-fill details from web" button drafts description/tagline/classification/specs via Gemini with Google Search grounding, flags the product `isAutoGenerated`, and requires the admin to review before saving. A "Find photos online" button searches Google Custom Search for real product photos and lets the admin pick one to download into the site. Both fail with a clear, actionable "add this key to `.env.local`" message when keys are missing — verified this graceful-failure behavior.
- **Chatbot** (`app/src/routes/api/chat.ts`, `app/src/lib/chat/gemini.server.ts`): built, server-proxied so the API key never reaches the browser, grounded in real company facts + the live catalog. **Will not answer until the user replaces the placeholder `GEMINI_API_KEY`.**
- **Brochures — in-page preview + labeling**: the "Preview brochure" button previously opened a new tab which some browsers/settings would download instead of display. Replaced with an in-page iframe PDF viewer (with its own Download / Open-in-new-tab / Close controls) that does not depend on browser settings — verified the correct brochure URL loads into the viewer. Any brochure served from `/brochures/generated/` now shows a visible disclaimer line in the UI: "AI-compiled reference sheet. Verify key specs with VKT before purchase."
- **Brochure pipeline — real-datasheet tier added**: `app/scripts/gen-products.mjs` now resolves each product's brochure in this order: (1) the user's 9 original real company PDFs (matched by slug pattern), (2) a new `public/brochures/researched/<slug>.pdf` tier for real manufacturer datasheets fetched from the web (with variant inheritance — e.g. fetching once for `hytera-hp708` also covers `hytera-hp708-lf` and `hytera-hp708-lf-ul913`), (3) the auto-generated reference-sheet fallback. Real/researched brochures do **not** get the "AI-compiled" disclaimer label. **Progress so far: 18 of 140 products now have a real manufacturer datasheet** (9 original + 5 newly researched files covering 9 products via inheritance: Motorola R7, Motorola TLK 100, Hytera HP708 [HP78X series brochure], Hytera HP608 [HP6 series brochure], Hytera HM788 [HM78X series brochure]). **122 products are still on the auto-generated fallback and need real datasheets fetched** — this is unfinished, ongoing work the user explicitly asked to continue slowly (see Incomplete Work and Recommended Next Steps).
- **Image cutout fixes**: 11 product photos that had bad backgrounds (visible black rectangles from an incomplete original cutout, or in one case a baked-in glossy screen reflection) were re-processed with `rembg` (u2net model) and re-pointed to `public/assets/products/clean/`: `hytera-hp71xex-iia`, `hytera-hp708-ul913`, `hytera-hr1068`, `motorola-r2`, `hytera-bp568` (+ `-lf`, `-lf-ul913` variants), `hytera-hp508` (+ `-lf`, `-lf-ul913` variants), and `hytera-pnc550` (also used to regenerate its 3D model without the reflection). Software-screenshot product photos (e.g. `hytera-smart-dispatch-plus`, a dispatch console screenshot) were deliberately **not** background-removed, since rembg would wreck a screenshot. **The user has only reviewed a small sample of the ~140-product catalog via screenshots — a full visual audit of all product images has not been done.**

## 5. Incomplete / not-yet-started work

In priority order based on how recently and directly the user raised each:

1. **Finish the real-datasheet brochure fetch for all 140 products.** 122 remain on the generated fallback. The user has explicitly said to take this slowly, product by product — do not skip this or re-claim it's not fully achievable. See Recommended Next Steps for the concrete plan and batching strategy already worked out.
2. **Resolve PNC380 / Motorola TLK 100 3D "bulkiness."** The `symmetry_mode:"on"` re-roll was the wrong lever (radios are not left-right symmetric — PTT/side buttons are one-sided; the actual problem is front-to-back depth guessing from a single photo, which no generation parameter fixes). The right fix, per the user's own suggestion, is **multi-image 3D generation** (`multi_image_to_3d` on the Higgsfield MCP) using 2-3 real angle photos (front/side/back) sourced from the web — this was proposed and agreed on with the user but **not yet executed for any product**. Do this for PNC380 and TLK 100 first as a proof, show the user, then decide whether to redo the other 6 flagships the same way. If a given product's real shape can't be found in enough angles, the fallback is to drop `model3d` for that product rather than ship an inaccurate shape.
3. **Product comparison feature** (Best Buy-style) on the Products page — brand new request, zero implementation yet. Needs a design decision on the interaction model (checkbox-to-compare vs. a persistent tray, how many products max, which fields display in the comparison table) before or during building. Should follow the existing design language (glass, dual-theme, mobile-first).
4. **Full visual audit of all ~140 product images**, not just the ones the user happened to screenshot. The bug pattern that was found (uncut originals in the `products/` root folder retaining a dark rectangular background) may exist on more products than the 11 already fixed — a systematic re-scan (there's already a border-darkness heuristic script used once, in the scratchpad, that could be re-run and extended) would be worth doing before calling images "done."
5. **User still needs to supply three things** before certain features work in production:
   - A real `GEMINI_API_KEY` (chatbot and AI text auto-fill do nothing until this is set — currently a placeholder value).
   - `GOOGLE_CSE_KEY` and `GOOGLE_CSE_ID` for the "Find photos online" admin feature (exact step-by-step instructions for obtaining both were given to the user in conversation — see Important Decisions for a summary, or re-derive from Google's own console if needed).
   - Confirmation of their Hostinger plan type (static vs Node.js hosting) before a deployment-ready build is produced.
6. **A brand-new GitHub repo under the user's own identity** has not been created. The currently-connected remote (`github.com/deekshitvegi/deekshitvegi.github.io`) is the user's OLD static marketing site and is a Pages-only repo — it cannot run this SSR app and per the hard rules everything should go into a new repo anyway. This has not been discussed as an immediate next step but is part of the original brief and remains outstanding.
7. Optional, mentioned once and not committed to: an editable **per-product FAQ** field (currently FAQs are auto-generated per category via `app/src/lib/catalog/enrich.ts`, not stored/edited per product). Only worth doing if the user asks.

## 6. Important decisions and their reasoning

- **3D previews are limited to a curated flagship set (8 products), not all 140.** No manufacturer-accurate 3D files exist for these radios; every model is an AI image-to-3D approximation. Blanketing the whole catalog would look inconsistent in quality and conflicts with the hard rule that product visuals must be real, not AI-generated. The user chose "flagship set (~6-8)" when explicitly asked to pick between that, "just keep the one demo," or "as many as possible."
- **Brochures should be real manufacturer datasheets fetched from the web, not AI-generated, wherever a real one exists.** This was a deliberate pivot after the user questioned the accuracy of the 131 auto-generated brochures. AI generation (Gemini) is now the fallback only for products with no findable published datasheet (mostly generic accessories: cables, connectors, spares). This is more accurate and is what an authorized-partner site should show.
- **There is no predictable URL pattern for manufacturer datasheets** (tested and confirmed — e.g. `hytera.us/media/Hytera_<MODEL>_DS-A.pdf` 404s for most models). Each has to be found via web search. However, **Hytera publishes official multi-model "series" brochures** (one PDF legitimately covers several related SKUs, e.g. the "HP78X" series brochure covers both HP708 and HP788) at a discoverable path pattern under `hytera.com/iwov-resources/hytera/02_products/9_documents/en_global/`. This meaningfully reduces the fetch count for Hytera's ~52 models down to roughly a dozen series PDFs. This insight should be reused and extended in the next session rather than re-discovered.
- **PDF text extraction does not work reliably on these manufacturer brochures** (they are graphical/marketing-layout PDFs with little or no extractable text layer — confirmed with `pypdf`). Verification of "does this PDF actually cover this product" must be done by **rendering the cover page to an image** (`pymupdf`/`fitz`, `doc[0].get_pixmap(...)`, then visually inspecting it) rather than by searching extracted text.
- **The Higgsfield/Meshy 3D generation tool must never be named anywhere user-facing** — it's fine in code comments and in conversation with the user, per the hard rule about no third-party branding. Cost is roughly 30 credits per generated model (confirmed via the tool's `get_cost` preflight).
- **`symmetry_mode` does not fix "bulky" 3D models.** This was a real mistake in an earlier turn, caught by the user asking "why symmetry though? is it actually symmetric?" — radios have one-sided controls (PTT, side buttons) so forcing symmetry risks mirroring those onto both sides, and it does nothing for front-to-back depth (the actual cause of bulkiness in single-photo reconstruction). Multi-image generation from real angle photos is the only genuine fix.
- **Deployment target is Hostinger, self-managed by the user** — do not build or suggest Cloudflare Workers deployment as the primary path (the codebase has Cloudflare Worker scaffolding from its original template, e.g. `wrangler.jsonc`, `app.manifest.json`, but the user's stated plan is Hostinger).
- **Google Custom Search key setup** (for when the user is ready): `GOOGLE_CSE_KEY` comes from Google Cloud Console (create a project, enable the "Custom Search API," create an API key under Credentials). `GOOGLE_CSE_ID` comes from https://programmablesearchengine.google.com (create an engine, set it to "Search the entire web," turn Image Search on, copy the Search Engine ID / `cx`). Both env var slots already exist (blank) in `app/.env.local` with inline comments describing these steps.

## 7. Files changed (this session and recent prior work, high-signal only)

- `app/src/routes/index.tsx` — home page, Split hero (final).
- `app/src/data/products.ts` — `Product` type (added `model3d?`, `model3dApprox?`), `KNOWN_CATEGORIES`/`categoriesForList()` (categories widened from a fixed union to free-text + dynamic listing), `OVERRIDES` map now includes `model3d` entries for the 8 flagships.
- `app/scripts/gen-products.mjs` — added the `researched/` brochure tier (`findResearchedBrochure` with variant-suffix stripping/inheritance), resolution order: original > researched > generated.
- `app/scripts/clean-images.py` — existing rembg cleanup pipeline (unchanged this session, but its `is_opaque()` border-sampling heuristic is why some bad cutouts slipped through originally — see Known Issues).
- `app/public/assets/products/clean/*.png` — 11 newly re-cut images (listed above).
- `app/public/assets/products/models/*.glb` — 8 flagship 3D models (HP708, HP788, PT580H Plus, PNC380, PNC550, R7, TLK100, NX-1200); PNC380/TLK100/PNC550 have been regenerated at least once each.
- `app/public/brochures/researched/*.pdf` — new folder, 5 files hosted so far (motorola-r7, motorola-tlk-100, hytera-hp708, hytera-hp608, hytera-hm788).
- `app/src/components/vkt/products-catalog.tsx` — dynamic category tabs (`categoriesForList`), 3D + PDF badges on cards, in-page PDF preview overlay (`preview` state, iframe viewer), "AI-compiled reference sheet" disclaimer, `IconDoc` added.
- `app/src/lib/admin/store.server.ts` — Trash: `deletedAt` on patches, `sweepExpiredTrash`, `restoreProduct`/`purgeProduct`/`listTrash`; category schema loosened to free-text `z.string()`.
- `app/src/routes/api/admin/products.$id.ts` — DELETE now soft-deletes; PATCH supports `{reset}`, `{restore}`, `{purge}`.
- `app/src/routes/api/admin/trash.ts` — new route, lists trashed items.
- `app/src/routes/admin.tsx` — category combobox+datalist, Trash panel + badge, AI auto-fill UI (buttons, candidate photo grid, status hints).
- `app/src/lib/admin/autofill.server.ts` — new file: `draftProductText` (Gemini + Google Search grounding), `searchProductImages` (Google Custom Search), `saveRemoteImage`, `autofillStatus`.
- `app/src/routes/api/admin/autofill.ts` — new route wiring the above.
- `app/.env.local` — added `GOOGLE_CSE_KEY=` / `GOOGLE_CSE_ID=` (blank) with setup instructions in comments.
- `app/src/lib/catalog/enrich.ts` — `STANDARD` map loosened from a fixed union key to `Record<string, string>` with a fallback, to tolerate admin-created categories.

## 8. Known issues / things to watch for

- **The preview browser pane used during this work reliably times out on screenshots when a `<model-viewer>` element is on the page** (it appears to be a pane-backgrounding/rAF issue, not a product bug — confirmed separately in an earlier phase by checking `document.hidden`/DOM geometry instead of screenshotting). Verify 3D-related changes via DOM/network inspection or by asking the user to look directly, not by relying on a screenshot succeeding.
- **The dev server may not be running in a fresh session** — start it before assuming any live-data checks (via `/api/admin/products` etc.) will work. See `vkt-runnable-env` guidance: run with `node app/node_modules/vite/bin/vite.js dev` (not `bun run`), from the `app/` directory; bun's isolated linker breaks Vite SSR (already fixed via `bunfig.toml` `linker = "hoisted"`, don't revert).
- **The 11 image re-cuts and 3 3D regenerations were verified programmatically** (checking for a baseColorTexture in the GLB material, checking dark-pixel percentage on image borders) and by the assistant looking at rendered PNGs — but the **user has only visually confirmed a handful of these themselves** (the PNC550 photo, the HP71XEx card in a screenshot). Treat "fixed" as "fixed pending user confirmation" for anything not explicitly approved in chat.
- **PNC380 and Motorola TLK 100 3D bulkiness is not resolved** — the symmetry re-roll was likely the wrong fix (see Important Decisions). Don't present these as done; the user has not confirmed they look right, and per the reasoning above they likely still don't.
- **The MT680 Plus official Hytera PDF is ~50MB** — too heavy to host as-is on the site and it also crashed a local PDF library (`pypdf`) when read. A lighter official source needs to be found, or the PDF needs to be compressed, before hosting it.
- **Some manufacturer/distributor sites block direct `curl` downloads** (returned empty response or an HTML block page instead of a PDF) — confirmed for `hytera-europe.com` and `aerothai.co.th` when fetching a PT580H Plus datasheet. A different mirror/distributor source, or a proper browser-based fetch, will be needed for those specific products.
- **~20 products from smaller brands** (Aspera, Access, Airmob, Skyfone, Kenwee, I-Comm) may not have any published online datasheet at all — these will likely need to stay on a clearly-labeled compiled reference sheet, which is an acceptable outcome per the user's own standard (the disclaimer exists precisely for this), not a failure to fix.
- **Accessories/consumables** (cables, connectors, chargers, batteries, spares, generic antennas) are not single well-documented SKUs in the same way radios are — real datasheets may not meaningfully exist for these either; a compiled, honest, VKT-authored spec sheet is the reasonable end state for this group, not a gap to keep chasing.


## Session update (2026-08-12) — home hero film + the editable-site request

### Done and verified: scroll-scrubbed hero film (16:9 dark only)

The home hero now scrubs a video instead of crossfading three stills, but ONLY for
the landscape dark presentation. Everything else still gets the stills.

- Asset: `app/public/assets/hero/film-wide-dark.mp4` — 1920x1080, 10.04s, 241
  frames, 3.2 MB. Built from two 5s Kling segments sharing a middle keyframe
  (wide hero -> tight macro -> three-radio group), joined by
  `scratchpad/hero/build_film.py`.
- Component: `app/src/components/vkt/hero-film.tsx`. CSS gate: `.hero-film-video`
  in `styles.css`, one media query `(min-width: 1024px)` combined with
  `.theme-dark`. **Widen that one query when the other cuts land.** The gate is
  deliberately WIDTH, not aspect ratio: an earlier `min-aspect-ratio: 3/2` gate
  made the film vanish back to the stills on any merely tall-ish window, which
  reads exactly like the old site returning.
- `RUNWAY_VH = 540`. That number is solved, not tuned by feel: it puts the end of
  the film at ~40% of total page scroll, where the user wanted the handover. The
  arithmetic is `R = (f*(Hrest - V) + V) / (1 - f)` for target fraction f, with
  Hrest the fixed pixel height of everything after the hero (~5354px) and V the
  viewport height. Re-solve it if the page below the hero grows. Because Hrest is
  in pixels and the runway is in vh, the percentage drifts on unusual window
  heights - it is a target, not a guarantee.
- The hero copy and the stills fall back everywhere the film is not active, so
  nothing regresses on mobile or in light theme; they just do not get the film.

### Tried and reverted: sections floating over the pinned film

The user asked for the trust band and the WHAT WE DO cards to ride over the film
rather than follow it. It was built (a `children` overlay slot on `HeroFilm`,
absolutely positioned inside the track and bottom-anchored so the film ran out as
the last card cleared) and then pulled back out, because it looked wrong: the
hero keeps its own stage copy in the lower-left of the frame, which is precisely
where the incoming sections arrive, so the two overlapped; the trust band also
rode up under the nav. Fading the hero copy out ahead of them was not enough.
Reviving it needs the hero copy to HARD-clear on its last stage and the trust
band to start below the nav safe area. The inert `children` slot is still in the
component with a comment, so the collision does not have to be rediscovered.


Two traps worth remembering, both already fixed, both will recur on the other cuts:

1. **Encode must pin a time base.** Letting PyAV infer timestamps produced a file
   whose container duration read as a single frame; the browser believes that and
   refuses to seek anywhere. Set `stream.time_base` and number `frame.pts`
   yourself. Also keep the GOP very short (`g=6`) — a seek can only land on a
   keyframe, and a default GOP makes scrubbing feel like mud.
2. **Never assign `currentTime` every scroll frame.** An assignment made while the
   element is already seeking is silently dropped, so the film freezes partway.
   Keep the wanted time in a variable and hand it over only when `!video.seeking`,
   re-pumping from the `seeked` event.

Known limitation, not yet addressed: after a fast scroll the film takes roughly a
second to settle on the target frame. It tracks correctly, it just catches up.

Still to cut: light-mode 16:9, and the tall/portrait versions for phones. The
photographic source frames for light mode do not exist yet.

### Requested, NOT started: fully editable site

The user wants to stop asking Claude for content and layout changes. Their words:
add or remove header tabs, reorder them, drop sections/cards/buttons anywhere,
redesign a page completely, add and delete whole pages. They proposed a second
login behind a `/fullyeditmode` route, separate from `/admin`.

**Do not treat this as an extension of the current admin.** The existing admin
(`app/src/routes/admin.tsx`, 1114 lines) edits PRODUCTS, and it already has
working create, update, DELETE, PATCH, image upload, AI autofill and Trash. Pages,
by contrast, are hand-written React components with the glass design language
baked in. Making them browser-editable means:

1. A stored page schema (ordered list of typed blocks with props) as the source of
   truth, living alongside the existing product patch-doc store in
   `app/src/lib/admin/store.server.ts`.
2. A block renderer mapping block type -> existing vkt component, so the design
   language stays enforced and the editor cannot produce off-brand output.
3. A catch-all route that renders a stored page by slug, so pages can be created
   and deleted without touching the filesystem.
4. Navigation as data rather than JSX, so header tabs become CRUD rows.
5. Only then the editing UI: tabbed admin, drag to reorder, inline prop editing.

Steps 1-4 are the real work; step 5 is comparatively easy once they exist. Doing
step 5 first against hand-written components is the trap to avoid.

Also outstanding from the same request, smaller and independent of the above:
reorganise `/admin` into tabs, and do a real responsiveness pass on it across
phone/tablet/laptop widths. The admin has never been checked below `lg`.

### Admin login (the user asked)

Route `/admin`. Password is `ADMIN_PASSWORD` in gitignored `app/.env.local`.
`ADMIN_DEV_NO_AUTH=true` is also set there, so the local dev server currently
skips the login entirely; that bypass is dead-code-eliminated in production
builds (`app/src/lib/admin/auth.server.ts`), so it cannot leak to Hostinger.


## Editable site: /admin and /fullyeditmode (2026-08-12)

Two separate logins, deliberately. `/admin` edits PRODUCTS, `/fullyeditmode`
edits the SITE. Different env vars (`ADMIN_PASSWORD` / `EDITOR_PASSWORD`),
different cookies (`vkt_admin` / `vkt_editor`), so holding one grants nothing on
the other. Both have a dev bypass (`ADMIN_DEV_NO_AUTH` / `EDITOR_DEV_NO_AUTH`)
that is dead-code-eliminated in production builds.

### /admin

CRUD verified end to end against the running server: POST creates AND updates
(upsert), PATCH is ONLY reset/restore/purge, DELETE soft-deletes to Trash.
Do not "fix" PATCH to take field updates - that is not a bug.

Three tabs: Products / Trash / Coverage. Filters: search, category,
subcategory (narrowed to the chosen category), and a "what's missing" filter
(no brochure / no 3D / AI-compiled). List groups into ~25 headed sections with
counts. Coverage tab computes its numbers live from the merged catalog so they
cannot drift. Verified at 390px with no horizontal overflow.

### /fullyeditmode

Three tabs:

  * **Pages** - create/delete pages built from a CLOSED set of typed blocks
    (hero, heading, richText, cardGrid, statStrip, cta, productGrid, spacer).
    Stored in `app/data/site.json`, rendered by
    `components/vkt/block-renderer.tsx` using the site's own components, so the
    editor cannot produce off-brand markup or colour and a design change
    updates every stored page at once. Stored content is NEVER HTML.
  * **Text on existing pages** - the home/about/etc pages are bespoke React and
    STAY that way; converting them to blocks would destroy the scroll film and
    the scrollytelling. Instead every editable string is declared in
    `lib/site/content-registry.ts`, components read it via `useContent(key)`,
    and overrides are stored per key. Clearing a field DELETES the override so
    the shipped wording returns - that is why the registry fallback is both the
    placeholder and the reset value. Overrides ride along on `/api/site`, which
    the header already fetches, so there is no extra request.
  * **Header** - nav as data. `PUT /api/site/nav` replaces the whole ordered
    list so reorder/rename/add/remove is one atomic write. `useNav()` falls back
    to `DEFAULT_NAV`, so a failed fetch degrades to the shipped header rather
    than an empty bar.

Stored pages live at `/p/<slug>`, NOT at the site root. A root catch-all would
share a namespace with every real and future route, so a stored page could
shadow `/products`. `RESERVED_SLUGS` is the second line of defence. The route
loader reads the store directly through a server fn rather than fetching its own
API - a relative fetch has no base URL during SSR.

### Block-level editing of the EXISTING pages

The bespoke sections are exposed as block types (`heroFilm`, `channels`,
`trustBand`) that render the REAL components, not approximations. So a page can
contain the actual scroll film and still be reordered.

"Make home page editable" (`POST /api/site/adopt {slug:"home"}`) writes
`homePageTemplate()` into the store. The template reproduces exactly what the
page already renders, so adopting changes nothing visually. `routes/index.tsx`
prefers the stored page and falls back to `HandBuiltHome` when there is none, so
DELETING the stored page reverts to the hand-built layout. Verified both ways.

Only `home` has a template. about / solutions / support need theirs mapped the
same way - mechanical, not automatic.

The hero block exposes four video slots (one per shape x theme; blank = keep the
shipped cut) and a drag pad that sets the copy position as percentages. With no
position set it keeps the original flex layout, so untouched pages are
pixel-identical.

### AI page building

`POST /api/site/build {brief}` -> Gemini returns block JSON, `build.server.ts`
re-types and clamps EVERY field, unknown block types are dropped, hrefs are
restricted to same-origin or https. The model never emits markup, CSS or colour,
so the worst case is an arrangement you disagree with. Results always come back
`published: false` and unsaved - describing a page and publishing one are
deliberately different actions.

### Still outstanding

  * Gemini autofill: plumbing exists per-product; the ask is a full auto-fill
    from just a product name plus a bulk "fill everything missing" run with a
    review step. Needs the real `GEMINI_API_KEY`.
  * 57 products have no brochure. Named models may have findable datasheets;
    ~26 are generic component types (antennas, filters, accessories) with no
    manufacturer datasheet in existence - rule 7 forbids inventing one.
  * 3D: 35/140 overall, but only walkie-talkies matter -> 35/68 handhelds, 33
    missing. Must be multi-image from verified real photos.
  * Only ONE product bundles multiple radios: `kenwood-nx-32-series`.

## 9. Tests run

- `tsc --noEmit` (via `node app/node_modules/typescript/bin/tsc --noEmit`) — run and passed clean after every code change in this session (category widening, Trash, admin autofill, badges, in-page PDF preview, image/3D data changes).
- `vite build` (via `node app/node_modules/vite/bin/vite.js build`) — run and passed (exit 0) after every code change in this session, including after all 8 3D models and both new brochure tiers were added, confirming bundle sizes stay reasonable and nothing broke at build time.
- **Manual/live-data verification** (via `fetch` calls against the running dev server's `/api/admin/*` routes and direct DOM inspection in the browser preview pane):
  - Trash: delete → soft-deleted (removed from live catalog, appears in Trash with 30 days remaining) → restore → reappears in catalog. Verified.
  - Editable categories: created a test product under a new category name → appeared in the merged product list and as a live catalog/admin filter tab → cleaned up (purged). Verified.
  - AI auto-fill: confirmed both the Gemini-drafted-text and Google-image-search endpoints correctly return a clear, actionable error when their respective API keys are missing/placeholder (current real-world state, since the user hasn't added the keys yet).
  - 3D models: verified each downloaded `.glb` file's material has a `baseColorTexture` (i.e. it is genuinely textured/colored, not a flat gray mesh) by parsing the GLB's embedded JSON chunk. Additionally took a real screenshot of the Motorola R7 3D preview rendering in full color in the product detail modal.
  - In-page PDF preview: confirmed via DOM inspection that clicking "Preview brochure" mounts an `<iframe>` pointed at the correct brochure URL.
  - Image re-cuts: visually inspected the before/after PNGs directly (not just measured) for at least the HP71XEx IIA (black rectangles → clean cutout) and PNC550 (reflection removed) cases.
- **No automated test suite exists in this repo** — verification has been typecheck + build + targeted manual/live checks throughout, per the project's actual tooling (there is no `npm test`/vitest/playwright setup found).

## 10. Recommended next steps (in order)

1. **Read this file plus the auto-memory files** (`vkt-catalog-architecture.md`, `vkt-remaining-work.md`, `vkt-runnable-env.md`) if available in the session's memory — they contain lower-level implementation detail (exact function names, line-level context) that complements this handoff.
2. **Confirm the dev server runs** (`node app/node_modules/vite/bin/vite.js dev` from `app/`) before making changes, and re-verify current state with a fresh `/api/admin/products` fetch rather than trusting any counts in this document as still-current (they were accurate as of this write, but time passes).
3. **Continue the real-datasheet brochure fetch**, product by product, at whatever pace the user wants (they explicitly said not to rush). Reuse the Hytera "series brochure" shortcut for the ~52 Hytera models still pending. Verify each fetched PDF by rendering its cover page (pymupdf) before hosting it — do not trust a URL just because a search engine suggested it matches. Track progress by counting `/brochures/generated/` vs `/brochures/researched/` occurrences in `products.generated.ts`, or by re-running the `getMergedProducts()` API and filtering on `brochureUrl`.
4. **Decide the PNC380/TLK100 3D fate**: either pursue multi-image 3D generation from real angle photos (search for front/side/back manufacturer photos, use the Higgsfield MCP's `multi_image_to_3d` model) and show the user a comparison, or drop `model3d` from those two products if good angle photos can't be found and a bulky approximation isn't acceptable.
5. **Scope and build the product comparison feature.** Recommend a quick check-in with the user (or a reasonable default given "Auto Mode" is active) on: how products get added to comparison (checkbox on each card vs. a "Compare" button that opens a picker), a max product count (Best Buy typically caps around 3-4), which fields appear in the comparison table (likely: image, name, brand, category/subcategory, key specs, price-on-request/enquire CTA), and whether it's a full-page view or a slide-in panel. Build it in the existing design language (glass cards, dual-theme, mobile-first, no new colors/fonts).
6. **Do a full, systematic visual audit of all ~140 product images** rather than continuing to fix only what the user happens to spot in screenshots — there is a reusable border-darkness detection approach (already used once) that can flag likely-bad cutouts for review before the user finds them.
7. Whenever the user is ready: get their real `GEMINI_API_KEY`, the two Google Custom Search values, and their Hostinger plan type, and pick up the AI-feature activation / deployment-prep work at that point.
8. **Create the new GitHub repo under the user's own identity** when the user is ready to have this project version-controlled remotely (it is not currently pushed anywhere new — only the old `deekshitvegi.github.io` Pages repo is connected, and that should probably be left alone / not touched without the user's explicit go-ahead, since it's their live old site).
