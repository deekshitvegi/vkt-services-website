/**
 * Local self-host shim for `@higgsfield/quanta/not-found`.
 *
 * Reproduces the small subset of the Quanta <NotFound> API that `__root.tsx`
 * uses (className, icon, title, subtitle, children) with VKT styling.
 */
import type { ReactNode } from "react";

export function NotFound({
  className = "",
  icon,
  title,
  subtitle,
  children,
}: {
  className?: string;
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      {icon ? (
        <div
          className="glass mb-6 flex h-16 w-16 items-center justify-center rounded-2xl"
          style={{ color: "var(--vkt-red-hot)" }}
        >
          {icon}
        </div>
      ) : null}
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      {subtitle ? (
        <p className="mt-2 max-w-sm text-[14.5px] leading-relaxed" style={{ color: "var(--vkt-text-muted)" }}>
          {subtitle}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export default NotFound;
