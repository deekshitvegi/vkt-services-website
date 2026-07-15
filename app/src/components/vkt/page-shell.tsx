/* Shared shell + hero for the inner marketing pages so every page carries the
 * same chrome (smooth scroll, cursor glow, scroll meter, nav, footer) and a
 * consistent hero band. Home keeps its own bespoke layout. */
import type { ReactNode } from "react";
import { ClientOnly, SmoothScroll } from "./motion";
import { CursorGlow } from "./chrome";
import { SignalMeter, WordRise } from "./scroll-effects";
import { Nav } from "./nav";
import { SiteFooter } from "./site-footer";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-x-clip">
      <ClientOnly>
        <SmoothScroll />
        <CursorGlow />
        <SignalMeter />
      </ClientOnly>
      <Nav />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHero({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative px-6 pt-32 pb-6 sm:pt-36">
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-xs tracking-[0.3em]" style={{ color: "var(--vkt-red-hot)" }}>
          {label}
        </p>
        <WordRise
          text={title}
          as="h1"
          className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-balance sm:text-5xl md:text-6xl"
        />
        {children ? (
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
            {children}
          </p>
        ) : null}
      </div>
    </section>
  );
}
