/* Interactive 3D product viewer (drag to orbit, scroll to zoom). Wraps Google's
 * <model-viewer> web component, lazy-loaded on the client only — so it never
 * runs during SSR and only ships to browsers that actually open a 3D model.
 * Shows the product photo as a poster until the GLB is ready. */
import { createElement, useEffect, useState } from "react";

export function ModelViewer({
  src,
  poster,
  alt,
}: {
  src: string;
  poster?: string | null;
  alt?: string;
}) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void import("@google/model-viewer")
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        /* leave the poster in place if the module fails to load */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        {poster ? (
          <img
            src={poster}
            alt={alt ?? ""}
            className="max-h-[82%] max-w-[82%] object-contain opacity-90"
          />
        ) : null}
        <span
          className="absolute bottom-3 font-mono text-[10px] tracking-[0.25em]"
          style={{ color: "#9b9ba3" }}
        >
          LOADING 3D…
        </span>
      </div>
    );
  }

  return createElement("model-viewer", {
    src,
    alt: alt ?? "Interactive 3D model",
    poster: poster ?? undefined,
    // user explicitly opened 3D — load now instead of waiting on the lazy
    // IntersectionObserver (which doesn't fire reliably inside the modal)
    loading: "eager",
    reveal: "auto",
    "camera-controls": true,
    "touch-action": "pan-y",
    "auto-rotate": true,
    "auto-rotate-delay": 400,
    "rotation-per-second": "16deg",
    "interaction-prompt": "none",
    "shadow-intensity": "0.5",
    "shadow-softness": "1",
    // neutral tone-mapping preserves the baked-in colours (aces desaturates);
    // slightly higher exposure so the texture reads instead of looking gray
    "tone-mapping": "neutral",
    "environment-image": "neutral",
    exposure: "1.25",
    "camera-orbit": "15deg 78deg 105%",
    "min-field-of-view": "22deg",
    "max-field-of-view": "45deg",
    style: {
      width: "100%",
      height: "100%",
      background: "transparent",
      ["--poster-color" as string]: "transparent",
    },
  });
}
