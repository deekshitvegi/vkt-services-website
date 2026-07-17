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
import { useEffect, useState } from "react";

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
): string | null {
  if (typeof document === "undefined" || w < 2 || h < 2) return null;
  const cvs = document.createElement("canvas");
  cvs.width = Math.ceil(w);
  cvs.height = Math.ceil(h);
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(cvs.width, cvs.height);
  const r = h / 2; // capsule radius
  const rim = Math.max(2, rimPx);
  const inner = Math.max(1, r - rim); // where the clear-ish middle ends

  for (let y = 0; y < cvs.height; y++) {
    for (let x = 0; x < cvs.width; x++) {
      // distance to the capsule's spine (a horizontal segment inset by r)
      const sx = Math.min(Math.max(x, r), w - r);
      const dx = x - sx;
      const dy = y - h / 2;
      const dist = Math.hypot(dx, dy);

      // signed radial gain: negative = sample toward centre (magnify),
      // positive = sample outward (rim bend). 0 outside the capsule.
      let g = 0;
      if (dist > 0 && dist <= r) {
        if (dist < inner) {
          g = -magnify * (dist / inner);
        } else {
          const t = smoothstep(0, 1, (dist - inner) / rim);
          g = -magnify + (1 + magnify) * t;
        }
      }

      const nx = dist > 0 ? (dx / dist) * g : 0;
      const ny = dist > 0 ? (dy / dist) * g : 0;

      const i = (y * cvs.width + x) * 4;
      img.data[i] = Math.round(128 + nx * 127); // R -> x displacement
      img.data[i + 1] = Math.round(128 + ny * 127); // G -> y displacement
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
}: {
  id: string;
  pillW: number;
  pillH: number;
  /** how hard the rim bends things (px at full rim) */
  strength?: number;
  /** how far the colour channels separate */
  dispersion?: number;
}) {
  const [map, setMap] = useState<string | null>(null);

  // Regenerate only when the capsule's dimensions actually change.
  const key = `${Math.round(pillW)}x${Math.round(pillH)}`;
  useEffect(() => {
    if (pillW < 2 || pillH < 2) return;
    // Thin rim: the video reference keeps ~70% of the capsule clean and bends
    // only near the edge. A wide band mangles the whole label.
    setMap(buildCapsuleMap(pillW, pillH, pillH * 0.18));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!map) return null;

  return (
    <svg aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0 }}>
      <defs>
        {/* Region extends past the pill so the rim can pull neighbouring
            letters INTO the capsule, like the reference video. The flood keeps
            everything the map doesn't cover neutral. */}
        <filter id={id} x="-25%" y="-25%" width="150%" height="150%" colorInterpolationFilters="sRGB">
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

          {/* Refract the backdrop. Each channel bends by a different amount ->
              the rainbow fringe you only see at the rim. */}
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
        </filter>
      </defs>
    </svg>
  );
}
