/* Shared site footer, matching the home page footer, for the inner pages. */
import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer
      className="mx-auto mt-16 max-w-6xl border-t px-6 pt-8 pb-10"
      style={{ borderColor: "var(--vkt-line)" }}
    >
      <nav
        aria-label="Footer"
        className="mb-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3"
      >
        {(
          [
            ["Products", "/products"],
            ["Solutions", "/solutions"],
            ["Support", "/support"],
            ["About", "/about"],
            ["Contact", "/contact"],
          ] as const
        ).map(([label, to]) => (
          <Link
            key={to}
            to={to}
            className="text-[13px] font-medium transition-colors duration-200 hover:text-[var(--vkt-red-hot)]"
            style={{ color: "var(--vkt-text-muted)" }}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-col items-center justify-between gap-6 text-center md:flex-row md:text-left">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/assets/vkt-logo.png"
            alt=""
            width={30}
            height={30}
            className="h-[30px] w-[30px] object-contain"
          />
          <div>
            <p className="text-sm font-semibold tracking-[0.14em] uppercase">
              VKT Services
            </p>
            <p className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
              Professional communication &amp; security solutions since 2008
            </p>
          </div>
        </Link>
        <p
          className="max-w-xs text-[12px] leading-relaxed"
          style={{ color: "var(--vkt-text-faint)" }}
        >
          4-14-59, Samrat Colony, West Marredpally, Secunderabad, Telangana
          500026, India
        </p>
        <p className="text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
          © {new Date().getFullYear()} VKT Services. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
