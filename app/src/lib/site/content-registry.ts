/* Every piece of text on the hand-built pages that can be edited from
 * /fullyeditmode.
 *
 * WHY A REGISTRY AND NOT SCRAPING. The editor has to show a list of editable
 * strings before anyone visits the page they live on, and it has to show the
 * ORIGINAL wording next to any override so an edit can be reverted. Neither is
 * possible by inspecting the rendered DOM. Declaring them here means the editor
 * gets labels, grouping, input sizing and defaults for free, and a string that
 * is not declared simply is not editable - which is the safe direction.
 *
 * The `fallback` is the single source of truth for the shipped copy: the
 * components pass their key to useContent() and get either the stored override
 * or this value. So changing shipped copy means changing it here, once.
 */

export type ContentEntry = {
  key: string;
  /** what the editor shows above the input */
  label: string;
  /** which page it appears on, used to group the editor list */
  group: string;
  /** render a textarea instead of a single-line input */
  multiline?: boolean;
  /** the shipped wording, used when no override is stored */
  fallback: string;
};

export const CONTENT: ContentEntry[] = [
  /* ------------------------------- home ---------------------------------- */
  { key: "home.wordmark", group: "Home", label: "Hero wordmark", fallback: "MEASURED" },

  { key: "home.stage1.eyebrow", group: "Home", label: "Stage 1 · eyebrow", fallback: "SINCE 2008 · SECUNDERABAD" },
  { key: "home.stage1.title", group: "Home", label: "Stage 1 · title", fallback: "Built to be trusted" },
  { key: "home.stage1.body", group: "Home", label: "Stage 1 · body", multiline: true,
    fallback: "Mission-critical radio for teams whose work does not pause when the network does." },

  { key: "home.stage2.eyebrow", group: "Home", label: "Stage 2 · eyebrow", fallback: "THE CRAFT" },
  { key: "home.stage2.title", group: "Home", label: "Stage 2 · title", fallback: "Engineered, not assembled" },
  { key: "home.stage2.body", group: "Home", label: "Stage 2 · body", multiline: true,
    fallback: "Sealed against dust and water, gloved-hand controls, a battery that outlasts the shift." },

  { key: "home.stage3.eyebrow", group: "Home", label: "Stage 3 · eyebrow", fallback: "THE RANGE" },
  { key: "home.stage3.title", group: "Home", label: "Stage 3 · title", fallback: "One partner, every band" },
  { key: "home.stage3.body", group: "Home", label: "Stage 3 · body", multiline: true,
    fallback: "DMR, TETRA and broadband PoC from Hytera, Motorola and Kenwood — supplied and supported." },

  { key: "home.cta.primary", group: "Home", label: "Hero button · primary", fallback: "Explore the catalog" },
  { key: "home.cta.secondary", group: "Home", label: "Hero button · secondary", fallback: "Talk to us" },

  { key: "home.trust.eyebrow", group: "Home", label: "Trust band · eyebrow", fallback: "AUTHORIZED PARTNER NETWORK" },

  { key: "home.capabilities.eyebrow", group: "Home", label: "What we do · eyebrow", fallback: "WHAT WE DO" },
  { key: "home.capabilities.title", group: "Home", label: "What we do · title",
    fallback: "One partner for the whole signal chain" },

  { key: "home.cap1.title", group: "Home", label: "Capability 1 · title", fallback: "Radios & systems" },
  { key: "home.cap1.body", group: "Home", label: "Capability 1 · body", multiline: true,
    fallback: "Authorized Hytera partner with the full range of two-way radio and digital communication devices, plus Motorola and Kenwood, with full warranty support." },
  { key: "home.cap2.title", group: "Home", label: "Capability 2 · title", fallback: "Security & surveillance" },
  { key: "home.cap2.body", group: "Home", label: "Capability 2 · body", multiline: true,
    fallback: "Body-worn cameras, CCTV, biometric systems and X-ray baggage scanners. Rugged, high-definition equipment for security and law enforcement." },
  { key: "home.cap3.title", group: "Home", label: "Capability 3 · title", fallback: "Install & maintain" },
  { key: "home.cap3.body", group: "Home", label: "Capability 3 · body", multiline: true,
    fallback: "From system design and installation to long-term maintenance and repair, our certified experts keep your network at peak performance for its whole life." },

  { key: "home.channels.eyebrow", group: "Home", label: "Channels · eyebrow", fallback: "TUNE THROUGH THE RANGE" },

  /* ------------------------------ site-wide ------------------------------ */
  { key: "site.cta.talk", group: "Site-wide", label: "Header button", fallback: "Talk to us" },
  { key: "site.footer.tagline", group: "Site-wide", label: "Footer tagline", multiline: true,
    fallback: "Professional communication & security solutions since 2008" },
];

const BY_KEY = new Map(CONTENT.map((c) => [c.key, c]));

/** The shipped wording for a key, or the key itself if it is not registered. */
export function contentFallback(key: string): string {
  return BY_KEY.get(key)?.fallback ?? key;
}

/** Registry entries grouped for the editor's list, in declaration order. */
export function contentGroups(): { group: string; entries: ContentEntry[] }[] {
  const out: { group: string; entries: ContentEntry[] }[] = [];
  for (const entry of CONTENT) {
    const last = out[out.length - 1];
    if (last && last.group === entry.group) last.entries.push(entry);
    else out.push({ group: entry.group, entries: [entry] });
  }
  return out;
}
