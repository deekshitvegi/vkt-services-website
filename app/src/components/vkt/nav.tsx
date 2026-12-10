/* VKT top nav — glass bar, real logo mark, tab links (lg+), theme toggle and a
 * "Talk to us" CTA. Below lg the tab links are hidden and navigation is handled
 * by the floating bottom tab bar (MobileTabBar) — no hamburger. */
import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "./chrome";
import { GlidingTabs, type GlideTab } from "./gliding-tabs";
import { useGlassBarLens } from "./liquid-lens";
import { useNav } from "../../lib/site/use-nav";

export function Nav() {
  /* Tabs come from the store so they can be added, renamed, reordered and
     hidden in /fullyeditmode. useNav falls back to the shipped list, so a
     failed fetch degrades to the normal header rather than an empty bar. */
  const items = useNav();
  const TABS: GlideTab[] = items.map((n) => ({ label: n.label, to: n.href }));

  // Real refraction on the whole bar (not just the pill): the bar's backdrop is
  // bent through a wide-capsule lens map. Same in light mode.
  const { ref: barRef, filter: barLens } = useGlassBarLens();
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6">
      {/* glass-ios (the liquid-glass material used by the phone tab bar) rather
          than plain .glass, so the desktop bar reads the same way. */}
      <div
        ref={barRef}
        className="glass-ios mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        {barLens}
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/assets/vkt-logo.png"
            alt="VKT Services"
            width={34}
            height={34}
            className="h-[34px] w-[34px] object-contain"
            draggable={false}
          />
          <span className="text-[15px] font-semibold tracking-[0.14em] uppercase">
            VKT<span style={{ color: "var(--vkt-red)" }}> Services</span>
          </span>
        </Link>

        <nav className="hidden lg:block" aria-label="Main">
          <GlidingTabs
            tabs={TABS}
            className="flex items-center gap-1"
            tabClassName="rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors duration-200"
            indicatorClassName="tab-active-lens rounded-full"
            activeColor="var(--vkt-text)"
            idleColor="var(--vkt-text-muted)"
            renderTab={(t) => t.label}
          />
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/contact"
            className="hidden items-center rounded-full px-5 py-2.5 text-[13.5px] font-semibold text-white transition-transform duration-200 hover:scale-[1.04] active:scale-95 sm:inline-flex"
            style={{
              background: "var(--vkt-red)",
              boxShadow: "0 1px 2px rgba(0,0,0,0.18)",
            }}
          >
            Talk to us
          </Link>
        </div>
      </div>
    </header>
  );
}
