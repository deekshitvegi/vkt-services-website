/* Floating liquid-glass bottom tab bar — phones only (hidden md+, where the
 * top nav / hamburger take over). Liquid-glass material (.glass-ios: heavy
 * content diffusion, refractive rim, top sheen) with a regular tab indicator:
 * the active tab simply tints red. Rendered once at the root (__root.tsx) so
 * it persists across navigations. */
import { GlidingTabs, type GlideTab } from "./gliding-tabs";
import { useGlassBarLens } from "./liquid-lens";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const TABS: GlideTab[] = [
  {
    label: "Home",
    to: "/",
    exact: true, // "/" must not match every route
    icon: (
      <svg viewBox="0 0 24 24" {...stroke} className="h-[21px] w-[21px]">
        <path d="M4 11l8-7 8 7" />
        <path d="M6 9.5V20h12V9.5" />
      </svg>
    ),
  },
  {
    label: "Products",
    to: "/products",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke} className="h-[21px] w-[21px]">
        <rect x="8" y="3.5" width="8" height="17" rx="2.2" />
        <path d="M10.5 3.5V2M13.5 3.5V2M10.5 7h3" />
        <circle cx="12" cy="13.5" r="2.4" />
      </svg>
    ),
  },
  {
    label: "Solutions",
    to: "/solutions",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke} className="h-[21px] w-[21px]">
        <circle cx="12" cy="12" r="2.2" />
        <path d="M8 8a5.6 5.6 0 0 0 0 8M16 16a5.6 5.6 0 0 0 0-8M5.2 5.2a9.5 9.5 0 0 0 0 13.6M18.8 18.8a9.5 9.5 0 0 0 0-13.6" />
      </svg>
    ),
  },
  {
    label: "Support",
    to: "/support",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke} className="h-[21px] w-[21px]">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="3.6" />
        <path d="M6.2 6.2l3 3M14.8 14.8l3 3M17.8 6.2l-3 3M9.2 14.8l-3 3" />
      </svg>
    ),
  },
  {
    label: "About",
    to: "/about",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke} className="h-[21px] w-[21px]">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 7.5v.5" />
      </svg>
    ),
  },
  {
    label: "Contact",
    to: "/contact",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke} className="h-[21px] w-[21px]">
        <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
        <path d="M4 8l8 5.5L20 8" />
      </svg>
    ),
  },
];

export function MobileTabBar() {
  const { ref: barRef, filter: barLens } = useGlassBarLens();
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 z-50 flex justify-center px-4 lg:hidden"
      style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}
    >
      {/* The pill is a single gliding element (GlidingTabs) rather than a tint
          on the active tab — it animates between tabs and can be dragged.
          It is a full pill so it stays concentric inside the pill-shaped bar
          (outer radius - 6px inset = inner radius). The bar's backdrop is
          refracted through the same lens (useGlassBarLens). */}
      <div ref={barRef} className="glass-ios w-full max-w-md px-2 py-1.5">
        {barLens}
        <GlidingTabs
          tabs={TABS}
          className="flex items-stretch justify-around"
          tabClassName="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-full px-0.5 py-1.5 transition-[color] duration-300 active:scale-90"
          indicatorClassName="tab-active-lens rounded-full"
          activeColor="var(--vkt-red-hot)"
          idleColor="var(--vkt-text-faint)"
          renderTab={(t) => (
            <>
              {t.icon}
              <span className="max-w-full truncate text-[9.5px] font-semibold">
                {t.label}
              </span>
            </>
          )}
        />
      </div>
    </nav>
  );
}
