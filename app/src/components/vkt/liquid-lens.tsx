/* The liquid-glass LENS.
 *
 * What the real thing does (see any iOS 26 tab bar): the selected pill is a
 * glass capsule and the label underneath is REFRACTED through it — letters bend
 * and smear where the rim crosses them, and the colour channels split into a
 * faint rainbow at the edge. The middle of the capsule stays clear; all the
 * action is at the rim, because that's where a lens has curvature.
 *
 * Why it's built this way:
 *   `backdrop-filter: url(#f)` CANNOT do this — Chromium parses it and silently
 *   ignores it, and no engine can sample the page behind an element. BUT
 *   `filter: url(#f)` on a normal element works everywhere. The pill only ever
 *   sits over content we own (the tab row), so instead of filtering the backdrop
 *   we filter the ROW, using a displacement map that is neutral everywhere
 *   except a capsule at the pill's current position.
 *
 * Cost: the map is a canvas image regenerated only when the pill's SIZE changes
 * (a handful of times), never per frame. Movement is done by feOffset, whose dx
 * we poke each frame — cheap.
 */
import { useEffect, useMemo, useRef, useState } from "react";

/** Neutral displacement = no shift. R=128 -> dx 0, G=128 -> dy 0. */
const NEUTRAL = "rgb(128,128,0)";

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Build a capsule "normal map": neutral in the middle, and near the rim the
 * pixels encode a vector pointing outward from the capsule surface. Feeding
 * that to feDisplacementMap makes the rim bend whatever is behind it, exactly
 * like the curved edge of a lens.
 */
export function buildCapsuleMap(w: number, h: number, rimPx: number): string | null {
  if (typeof document === "undefined" || w < 2 || h < 2) return null;
  const cvs = document.createElement("canvas");
  cvs.width = Math.ceil(w);
  cvs.height = Math.ceil(h);
  const ctx = cvs.getContext("2d");
  if (!ctx) return null;

  const img = ctx.createImageData(cvs.width, cvs.height);
  const r = h / 2; // capsule radius
  const rim = Math.max(2, rimPx);

  for (let y = 0; y < cvs.height; y++) {
    for (let x = 0; x < cvs.width; x++) {
      // distance to the capsule's spine (a horizontal segment inset by r)
      const sx = Math.min(Math.max(x, r), w - r);
      const dx = x - sx;
      const dy = y - h / 2;
      const dist = Math.hypot(dx, dy) || 0.0001;

      // 0 through the clear middle, ramping to 1 as we reach the rim
      const t = smoothstep(r - rim, r, dist);
      // outward normal
      const nx = (dx / dist) * t;
      const ny = (dy / dist) * t;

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
 * The filter itself. `offsetRef` is handed back so the caller can slide the
 * capsule every frame from its animation loop without re-rendering React.
 */
export function LiquidLensFilter({
  id,
  pillW,
  pillH,
  offsetRef,
  strength = 22,
  dispersion = 5,
}: {
  id: string;
  pillW: number;
  pillH: number;
  offsetRef: React.MutableRefObject<SVGFEOffsetElement | null>;
  /** how hard the rim bends things */
  strength?: number;
  /** how far the colour channels separate */
  dispersion?: number;
}) {
  const [map, setMap] = useState<string | null>(null);

  // Regenerate only when the capsule's dimensions actually change.
  const key = `${Math.round(pillW)}x${Math.round(pillH)}`;
  useEffect(() => {
    if (pillW < 2 || pillH < 2) return;
    setMap(buildCapsuleMap(pillW, pillH, pillH * 0.42));
  }, [key, pillW, pillH]);

  const ids = useMemo(
    () => ({ flood: `${id}-flood`, img: `${id}-img`, off: `${id}-off`, map: `${id}-map` }),
    [id],
  );

  if (!map) return null;

  return (
    <svg aria-hidden="true" focusable="false" style={{ position: "absolute", width: 0, height: 0 }}>
      <defs>
        <filter id={id} x="-10%" y="-30%" width="120%" height="160%" colorInterpolationFilters="sRGB">
          {/* neutral field, so everything outside the capsule is undistorted */}
          <feFlood floodColor={NEUTRAL} result={ids.flood} />
          {/* the capsule map, slid to the pill's position each frame */}
          <feImage href={map} x="0" y="0" width={pillW} height={pillH} result={ids.img} />
          <feOffset ref={offsetRef} in={ids.img} dx="0" dy="0" result={ids.off} />
          <feComposite in={ids.off} in2={ids.flood} operator="over" result={ids.map} />

          {/* Refract. Each channel bends by a different amount -> the rainbow
              fringe you only ever see at the rim. */}
          <feDisplacementMap
            in="SourceGraphic"
            in2={ids.map}
            scale={strength + dispersion}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dR"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2={ids.map}
            scale={strength}
            xChannelSelector="R"
            yChannelSelector="G"
            result="dG"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2={ids.map}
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
