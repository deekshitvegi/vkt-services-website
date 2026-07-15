/**
 * Local self-host shim for `@higgsfield/quanta/button`.
 *
 * The original Quanta UI package ships only on the Higgsfield platform and is
 * not vendored into this self-hosted repo. `__root.tsx` uses `button(...)` to
 * class-name its 404 / error-boundary buttons, so this shim reproduces that
 * one function with the VKT liquid-glass design language (red primary, glass
 * outline). Returns a Tailwind class string — no runtime deps.
 */

type Variant = "primary" | "outline" | "secondary";
type Size = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold " +
  "transition-transform duration-150 hover:scale-[1.03] active:scale-95 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--vkt-red-hot)]";

const SIZES: Record<Size, string> = {
  sm: "px-4 py-2 text-[13px]",
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-[15px]",
};

const VARIANTS: Record<Variant, string> = {
  primary:
    "text-white bg-[var(--vkt-red)] shadow-[0_4px_20px_rgba(176,30,36,0.35)]",
  secondary:
    "text-[var(--vkt-text)] bg-[var(--vkt-red-soft)] hover:bg-[var(--vkt-red-soft)]",
  outline:
    "glass text-[var(--vkt-text)]",
};

export function button(
  opts: { variant?: Variant; size?: Size } = {},
  extra = "",
): string {
  const variant = VARIANTS[opts.variant ?? "primary"];
  const size = SIZES[opts.size ?? "md"];
  return [BASE, size, variant, extra].filter(Boolean).join(" ");
}

export default button;
