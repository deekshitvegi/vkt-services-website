/* Liquid-glass refraction filter.
 *
 * Plain backdrop blur frosts what's behind the glass; it doesn't BEND it. Real
 * glass (and Apple's Liquid Glass) refracts — the background warps as it passes
 * through, and the colour channels separate very slightly at the edges
 * (chromatic dispersion), which is what reads as "looking through water".
 *
 * This renders the SVG filter once at the root; `.glass-ios` pulls it into its
 * backdrop-filter chain (see styles.css, behind an @supports guard so browsers
 * without SVG-in-backdrop-filter just keep the plain blur).
 *
 * Deliberately STATIC (no animated turbulence): it is re-evaluated whenever the
 * backdrop changes (i.e. on scroll), so an animating map would burn frames for
 * no real gain. The warp already "flows" because the content moves behind it.
 */
export function GlassFilter() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
    >
      <defs>
        <filter
          id="vkt-liquid-glass"
          x="-15%"
          y="-15%"
          width="130%"
          height="130%"
          colorInterpolationFilters="sRGB"
        >
          {/* Soft, low-frequency noise = slow rolling distortion rather than
              a fizzy grain. Wider on X so it reads as horizontal water flow. */}
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.008 0.016"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation="2.4" result="map" />

          {/* Chromatic dispersion: bend R / G / B by different amounts, then
              recombine. The channel split only shows where the warp is
              strongest, so edges get a faint prismatic shimmer. */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale="14"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispR"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale="9"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispG"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale="4"
            xChannelSelector="R"
            yChannelSelector="G"
            result="dispB"
          />
          <feColorMatrix
            in="dispR"
            type="matrix"
            values="1 0 0 0 0
                    0 0 0 0 0
                    0 0 0 0 0
                    0 0 0 1 0"
            result="onlyR"
          />
          <feColorMatrix
            in="dispG"
            type="matrix"
            values="0 0 0 0 0
                    0 1 0 0 0
                    0 0 0 0 0
                    0 0 0 1 0"
            result="onlyG"
          />
          <feColorMatrix
            in="dispB"
            type="matrix"
            values="0 0 0 0 0
                    0 0 0 0 0
                    0 0 1 0 0
                    0 0 0 1 0"
            result="onlyB"
          />
          <feBlend in="onlyR" in2="onlyG" mode="screen" result="rg" />
          <feBlend in="rg" in2="onlyB" mode="screen" />
        </filter>
      </defs>
    </svg>
  );
}
