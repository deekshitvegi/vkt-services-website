/* Site structure as DATA, not JSX.
 *
 * The catalog admin edits products; this edits the SITE — the header tabs and
 * the pages themselves. Pages were hand-written React components, which is why
 * every layout change previously needed a developer. A page is now an ordered
 * list of typed blocks, each block a known component plus its props, so the
 * editor can add, reorder and delete without touching the filesystem.
 *
 * Two deliberate constraints:
 *
 *  1. Blocks are a CLOSED set. The editor cannot invent markup or colours, so
 *     anything it produces still lands inside the established design language.
 *     Adding a new block type is a code change on purpose.
 *  2. Nothing here is HTML. Props are plain values; the renderer decides how
 *     they are drawn. That keeps stored content safe to render and means a
 *     design change updates every stored page at once.
 */

export type NavItem = {
  id: string;
  label: string;
  /** internal path ("/products") or absolute URL */
  href: string;
  /** hidden items stay in the store but are not rendered */
  hidden?: boolean;
};

/** Every block type the renderer knows how to draw. */
export type BlockType =
  | "hero"
  | "heading"
  | "richText"
  | "cardGrid"
  | "statStrip"
  | "cta"
  | "productGrid"
  | "spacer"
  /* Bespoke sections, exposed as blocks so the pages that use them stay
     composable. The COMPONENT stays in code - these carry no layout, only the
     handful of knobs worth exposing - but because they are blocks they can be
     reordered, removed and added like anything else. This is what makes the
     existing pages editable without converting them into generic markup and
     losing what makes them good. */
  | "heroFilm"
  | "channels"
  | "trustBand";

export type Card = {
  id: string;
  title: string;
  body: string;
  /** name of a thin-stroke icon in the renderer's icon map */
  icon?: string;
};

export type Block =
  | { id: string; type: "hero"; eyebrow?: string; title: string; body?: string;
      primaryLabel?: string; primaryHref?: string; secondaryLabel?: string; secondaryHref?: string }
  | { id: string; type: "heading"; eyebrow?: string; title: string; body?: string }
  | { id: string; type: "richText"; body: string }
  | { id: string; type: "cardGrid"; columns?: 2 | 3 | 4; cards: Card[] }
  | { id: string; type: "statStrip"; stats: { id: string; value: string; label: string }[] }
  | { id: string; type: "cta"; title: string; body?: string; label: string; href: string }
  | { id: string; type: "productGrid"; category?: string; limit?: number }
  | { id: string; type: "spacer"; size?: "sm" | "md" | "lg" }
  | {
      id: string;
      type: "heroFilm";
      /* Which cut plays for each viewport shape and theme. Absent means "use
         the shipped file", so an existing block keeps working and only the
         cuts you actually replace change. */
      films?: { wideDark?: string; wideDay?: string; tallDark?: string; tallDay?: string };
      /* Where the copy block sits, as a percentage of the frame. Stored as
         numbers rather than a preset because the editor positions it by drag;
         defaults reproduce the current bottom-left placement. */
      copyX?: number;
      copyY?: number;
      copyAlign?: "left" | "center" | "right";
    }
  | { id: string; type: "channels" }
  | { id: string; type: "trustBand"; brands?: string[] };

export type Page = {
  /** url segment; "" is reserved for the home page and is never editable here */
  slug: string;
  title: string;
  /** <meta name="description"> */
  description?: string;
  blocks: Block[];
  /** draft pages resolve to 404 for the public */
  published?: boolean;
};

export type SiteDoc = {
  version: number;
  nav: NavItem[];
  pages: Page[];
  /* Overrides for text that lives in the hand-built pages (home, about,
     solutions, support, contact). Those pages are bespoke React - scroll film,
     scrollytelling channels, tilt cards - and converting them into generic
     blocks would throw away the parts that make the site good. So the LAYOUT
     stays in code and only the WORDS become data: key -> replacement string,
     absent key means the code's own default is used. */
  content?: Record<string, string>;
};

export const SITE_DOC_VERSION = 1;

/** Routes that already exist as real files. A stored page may never claim one
 *  of these, or it would shadow a hand-built route and silently break it. */
export const RESERVED_SLUGS = new Set([
  "", "products", "solutions", "support", "about", "contact",
  "admin", "fullyeditmode", "api", "assets", "brochures",
  "robots.txt", "sitemap.xml",
]);

export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function newId(prefix = "b"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

/** The header as it ships today, used to seed the store on first run so the
 *  editor starts from the real site rather than an empty list. */
export const DEFAULT_NAV: NavItem[] = [
  { id: "nav_products", label: "Products", href: "/products" },
  { id: "nav_solutions", label: "Solutions", href: "/solutions" },
  { id: "nav_support", label: "Support", href: "/support" },
  { id: "nav_about", label: "About", href: "/about" },
  { id: "nav_contact", label: "Contact", href: "/contact" },
];

/* The home page expressed as blocks, byte-for-byte the sections it already
 * renders. "Adopting" the home page writes this into the store; from then on
 * the route renders from the store and every section can be reordered, removed
 * or joined by new ones. Nothing about the output changes on adoption - that is
 * the point, and it is what makes the migration safe to undo (delete the stored
 * page and the hand-built layout comes back). */
export function homePageTemplate(): Page {
  return {
    slug: "home",
    title: "Home",
    published: true,
    blocks: [
      { id: newId(), type: "heroFilm" },
      { id: newId(), type: "trustBand", brands: ["HYTERA", "MOTOROLA SOLUTIONS", "KENWOOD"] },
      {
        id: newId(),
        type: "heading",
        eyebrow: "WHAT WE DO",
        title: "One partner for the whole signal chain",
      },
      {
        id: newId(),
        type: "cardGrid",
        columns: 3,
        cards: [
          {
            id: newId("c"),
            icon: "radio",
            title: "Radios & systems",
            body: "Authorized Hytera partner with the full range of two-way radio and digital communication devices, plus Motorola and Kenwood, with full warranty support.",
          },
          {
            id: newId("c"),
            icon: "shield",
            title: "Security & surveillance",
            body: "Body-worn cameras, CCTV, biometric systems and X-ray baggage scanners. Rugged, high-definition equipment for security and law enforcement.",
          },
          {
            id: newId("c"),
            icon: "wrench",
            title: "Install & maintain",
            body: "From system design and installation to long-term maintenance and repair, our certified experts keep your network at peak performance for its whole life.",
          },
        ],
      },
      { id: newId(), type: "channels" },
      {
        id: newId(),
        type: "cta",
        title: "Tell us what your teams need",
        body: "We design, supply, install and maintain. One partner, start to finish.",
        label: "Talk to us",
        href: "/contact",
      },
    ],
  };
}
