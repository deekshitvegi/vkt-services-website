/* The liquid-glass LENS.
 *
 * What the real thing does (see any iOS 26 tab bar): the selected pill is a
 * glass capsule and the label underneath is REFRACTED through it — the label
 * magnifies slightly under the capsule, letters bend and smear where the rim
 * crosses them, and the colour channels split into a faint rainbow at the
 * edge. The middle stays clear; the action is at the rim, where the curvature
 * is.
 *
 * Architecture (learned the hard way):
 *   The pill carries `backdrop-filter: url(#capsule-map)` and paints ABOVE the
 *   label, so the crisp label behind it is displaced through a capsule-shaped
 *   lens map. Modern Chromium supports SVG filters in backdrop-filter (this is
 *   how the well-known liquid-glass web demos work); Safari/Firefox don't, and
 *   simply keep the plain tinted pill — graceful fallback.
 *
 *   Two traps we hit before, kept here so they aren't re-introduced:
 *   1. Do NOT put blur() before url() in the chain — displacing an already
 *      blurred backdrop shows nothing. The lens wants the crisp label.
 *   2. Filtering the ROW (filter: url() + a neutral-field map + feOffset) does
 *      work, but the effect only exists where the rim happens to cross letters
 *      and reads far weaker than the reference video.
 *
 * The map is a canvas image regenerated only when the pill's SIZE changes, and
 * it rides with the pill for free because the filter is attached to the pill.
 */
import { useEffect, useId, useState } from "react";

/** Neutral displacement = no shift. R=128 -> dx 0, G=128 -> dy 0. */
const NEUTRAL = "rgb(128,128,0)";

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Build a capsule LENS map — a convex-lens displacement profile:
 *
 *   - interior: pixels sample slightly TOWARD the centre, so whatever sits
 *     under the capsule is gently MAGNIFIED (the iOS pill visibly enlarges
 *     the label under it);
 *   - rim band: the sampling vector sweeps hard OUTWARD, so letters crossing
 *     the rim bend and smear exactly like the reference video;
 *   - outside the capsule (the rect's corners): strictly neutral — the old
 *     version warped those too, which was a bug.
 *
 * Fed to feDisplacementMap, R = x-shift, G = y-shift, 128 = no shift.
 */
export function buildCapsuleMap(
  w: number,
  h: number,
  rimPx: number,
  magnify = 0.12,
  radius?: number,
): string | null {
  if (typeof document === "undefined" || w < 2 || h < 2) return null;
  const cvs = document.createElement("canvas");
  cvs.width = Math.ceil(w);
  cvs.height = Math.ceil(h);
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(cvs.width, cvs.height);
  // Rounded-rect lens; radius = h/2 gives the capsule (pills, bars).
  const R = Math.max(1, Math.min(radius ?? h / 2, Math.min(w, h) / 2));
  const rim = Math.max(2, rimPx);
  const cx = w / 2;
  const cy = h / 2;
  const bx = w / 2 - R; // half-extent of the straight section
  const by = h / 2 - R;
  const maxEdge = Math.min(w, h) / 2; // deepest possible edge distance

  for (let y = 0; y < cvs.height; y++) {
    for (let x = 0; x < cvs.width; x++) {
      // signed distance to the rounded-rect edge (negative inside)
      const px = x - cx;
      const py = y - cy;
      const qx = Math.abs(px) - bx;
      const qy = Math.abs(py) - by;
      const qcx = Math.max(qx, 0);
      const qcy = Math.max(qy, 0);
      const outD = Math.hypot(qcx, qcy) - R;
      const edgeDist = -outD; // >0 inside, 0 at edge

      // outward surface normal at this pixel
      let nxu = 0;
      let nyu = 0;
      if (qcx > 0 || qcy > 0) {
        const len = Math.hypot(qcx, qcy) || 1;
        nxu = (Math.sign(px) * qcx) / len;
        nyu = (Math.sign(py) * qcy) / len;
      } else {
        // deep interior: nearest edge is along the less-inset axis
        if (qx > qy) nxu = Math.sign(px) || 1;
        else nyu = Math.sign(py) || 1;
      }

      // signed radial gain: negative = sample toward centre (magnify),
      // positive = sample outward (rim bend). 0 outside the shape.
      let g = 0;
      if (edgeDist >= 0) {
        if (edgeDist >= rim) {
          const span = Math.max(1, maxEdge - rim);
          g = -magnify * Math.max(0, 1 - (edgeDist - rim) / span);
        } else {
          const t = smoothstep(0, 1, 1 - edgeDist / rim);
          g = -magnify + (1 + magnify) * t;
        }
      }

      const i = (y * cvs.width + x) * 4;
      img.data[i] = Math.round(128 + nxu * g * 127); // R -> x displacement
      img.data[i + 1] = Math.round(128 + nyu * g * 127); // G -> y displacement
      img.data[i + 2] = 0;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cvs.toDataURL();
}

/**
 * The filter itself. Attach to the PILL as
 * `backdrop-filter: url(#id) ...` — the map aligns with the pill's box and
 * rides with it as the spring moves, no per-frame plumbing needed.
 */
export function LiquidLensFilter({
  id,
  pillW,
  pillH,
  strength = 24,
  dispersion = 6,
  rimFraction = 0.18,
  magnify = 0.12,
  chromatic = true,
  radius,
}: {
  id: string;
  pillW: number;
  pillH: number;
  /** how hard the rim bends things (px at full rim) */
  strength?: number;
  /** how far the colour channels separate */
  dispersion?: number;
  /** rim band thickness as a fraction of height (thin = sharp edge lens) */
  rimFraction?: number;
  /** interior magnification */
  magnify?: number;
  /** split R/G/B (rainbow rim). Off is ~3x cheaper — use for large bars. */
  chromatic?: boolean;
  /** corner radius of the lens shape; defaults to height/2 (capsule) */
  radius?: number;
}) {
  const [map, setMap] = useState<string | null>(null);

  // Regenerate only when the capsule's dimensions/profile actually change.
  const key = `${Math.round(pillW)}x${Math.round(pillH)}:${rimFraction}:${magnify}:${radius ?? "cap"}`;
  useEffect(() => {
    if (pillW < 2 || pillH < 2) return;
    setMap(buildCapsuleMap(pillW, pillH, Math.min(pillW, pillH) * rimFraction, magnify, radius));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!map) return null;

  return (
    <svg aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0 }}>
      <defs>
        {/* Region extends past the box so the rim can pull neighbouring content
            INTO the capsule. The flood keeps everything the map doesn't cover
            neutral. */}
        <filter
          id={id}
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feFlood floodColor={NEUTRAL} result="flood" />
          <feImage
            href={map}
            x="0"
            y="0"
            width={pillW}
            height={pillH}
            preserveAspectRatio="none"
            result="img"
          />
          <feComposite in="img" in2="flood" operator="over" result="map" />

          {chromatic ? (
            <>
              {/* Each channel bends by a different amount -> rainbow rim. */}
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={strength + dispersion}
                xChannelSelector="R"
                yChannelSelector="G"
                result="dR"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={strength}
                xChannelSelector="R"
                yChannelSelector="G"
                result="dG"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={strength - dispersion}
                xChannelSelector="R"
                yChannelSelector="G"
                result="dB"
              />
              <feColorMatrix
                in="dR"
                type="matrix"
                values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="cR"
              />
              <feColorMatrix
                in="dG"
                type="matrix"
                values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
                result="cG"
              />
              <feColorMatrix
                in="dB"
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
                result="cB"
              />
              <feBlend in="cR" in2="cG" mode="screen" result="cRG" />
              <feBlend in="cRG" in2="cB" mode="screen" />
            </>
          ) : (
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={strength}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          )}
        </filter>
      </defs>
    </svg>
  );
}

/**
 * Apply the lens to any element (a whole glass BAR, not just the pill) via its
 * backdrop-filter. Returns a ref to put on the element and the <filter> JSX to
 * render alongside. Regenerates the capsule map on resize; leaves the element's
 * CSS backdrop-filter untouched where SVG-in-backdrop-filter is unsupported
 * (Safari/Firefox keep their plain blur).
 */
export function useGlassBarLens<T extends HTMLElement = HTMLDivElement>({
  strength = 28,
  rimFraction = 0.46,
  magnify = 0.09,
  blur = 2,
  saturate = 1.6,
  brightness = 1.04,
}: {
  strength?: number;
  rimFraction?: number;
  magnify?: number;
  blur?: number;
  saturate?: number;
  brightness?: number;
} = {}) {
  // Callback ref (not a ref object): panels that mount LATE (modals, the chat
  // panel behind `open &&`) must still get measured when they appear.
  const [el, setEl] = useState<T | null>(null);
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = `vkt-glassbar-${rawId}`;
  const [dims, setDims] = useState({ w: 0, h: 0, r: 0 });
  const [supported] = useState(
    () =>
      typeof CSS !== "undefined" &&
      (CSS.supports("backdrop-filter", "url(#x)") ||
        CSS.supports("-webkit-backdrop-filter", "url(#x)")),
  );

  useEffect(() => {
    if (!el || !supported) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      // Lens shape follows the element's own corner radius (999px pills clamp
      // to height/2 in the map builder).
      const br = parseFloat(getComputedStyle(el).borderTopLeftRadius) || rect.height / 2;
      setDims((d) =>
        Math.round(d.w) === Math.round(rect.width) &&
        Math.round(d.h) === Math.round(rect.height) &&
        Math.round(d.r) === Math.round(br)
          ? d
          : { w: rect.width, h: rect.height, r: br },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el, supported]);

  useEffect(() => {
    if (!el || !supported || dims.w < 2) return;
    // url() FIRST (bend the crisp backdrop), light blur AFTER (glass frost).
    const bf = `url(#${id}) saturate(${saturate}) brightness(${brightness})${blur ? ` blur(${blur}px)` : ""}`;
    el.style.backdropFilter = bf;
    el.style.setProperty("-webkit-backdrop-filter", bf);
    return () => {
      el.style.backdropFilter = "";
      el.style.removeProperty("-webkit-backdrop-filter");
    };
  }, [el, dims, id, blur, saturate, brightness, supported]);

  const ref = setEl;

  const filter =
    supported && dims.w > 1 ? (
      <LiquidLensFilter
        id={id}
        pillW={dims.w}
        pillH={dims.h}
        strength={strength}
        rimFraction={rimFraction}
        magnify={magnify}
        chromatic={false}
        radius={dims.r}
      />
    ) : null;

  return { ref, filter };
}
