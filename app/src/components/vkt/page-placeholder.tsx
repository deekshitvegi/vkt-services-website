/* Shared placeholder for pages that will be built in later phases. */
import { Link } from "@tanstack/react-router";
import { Nav } from "./nav";

export function PagePlaceholder({ title }: { title: string }) {
  return (
    <div className="relative min-h-[100svh]">
      <Nav />
      <div className="flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
        <p
          className="font-mono text-xs tracking-[0.3em]"
          style={{ color: "var(--vkt-red-hot)" }}
        >
          CHANNEL STANDBY
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          {title}
        </h1>
        <p
          className="mt-4 max-w-md text-[15px] leading-relaxed"
          style={{ color: "var(--vkt-text-muted)" }}
        >
          This page is being tuned in. Full content is on the way.
        </p>
        <Link
          to="/"
          className="glass mt-9 inline-flex items-center gap-2 rounded-full px-6 py-3 text-[14px] font-semibold transition-transform duration-200 hover:scale-[1.04] active:scale-95"
          style={{ borderRadius: 999 }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Back home
        </Link>
      </div>
    </div>
  );
}

