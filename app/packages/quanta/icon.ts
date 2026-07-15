/**
 * Local self-host shim for `@higgsfield/quanta/icon`.
 *
 * Only the `IconGlyph` type is consumed (as a cast target in
 * `src/lib/quanta-material-icons.ts`). Typed as a generic SVG React component
 * so the Material-Symbols svgr glyphs satisfy it.
 */
import type { FC, SVGProps } from "react";

export type IconGlyph = FC<SVGProps<SVGSVGElement>>;
