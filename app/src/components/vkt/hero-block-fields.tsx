/* Editor controls for the scroll-film hero block.
 *
 * Two things the block exposes that no other block does:
 *
 *  1. FOUR video cuts, not one. The hero picks its file from the viewport shape
 *     and the active theme, so replacing "the video" means four independent
 *     slots. Leaving one blank keeps the shipped cut, which is why each field
 *     shows the shipped filename as its placeholder rather than being
 *     pre-filled - a pre-filled value could not express "unchanged".
 *
 *  2. A DRAG TARGET for the copy. Typing coordinates to place text is a poor
 *     way to judge a composition, so the position is set by dragging a marker
 *     on a frame-shaped pad. The pad is 16:9 with the hero's own poster behind
 *     it, so the drop point corresponds to something recognisable rather than
 *     an empty rectangle. Coordinates are stored as percentages so the position
 *     holds across viewport sizes.
 */
import { useCallback, useRef } from "react";

import type { Block } from "../../lib/site/schema";

type HeroBlock = Extract<Block, { type: "heroFilm" }>;

const SLOTS = [
  { key: "wideDark", label: "Landscape · dark", shipped: "film-wide-dark.mp4" },
  { key: "wideDay", label: "Landscape · light", shipped: "film-wide-day.mp4" },
  { key: "tallDark", label: "Portrait · dark", shipped: "film-tall-dark.mp4" },
  { key: "tallDay", label: "Portrait · light", shipped: "film-tall-day.mp4" },
] as const;

const INPUT =
  "rounded-xl px-3 py-2 text-[13px] outline-none focus:ring-2 focus:ring-[var(--vkt-red)]";

const inputStyle: React.CSSProperties = {
  background: "var(--vkt-bg-elevated)",
  border: "1px solid var(--vkt-line)",
  color: "var(--vkt-text)",
};

export function HeroBlockFields({
  block,
  onChange,
}: {
  block: HeroBlock;
  onChange: (b: HeroBlock) => void;
}) {
  const padRef = useRef<HTMLDivElement>(null);
  const x = block.copyX ?? 6;
  const y = block.copyY ?? 72;

  /* Pointer events rather than drag events: HTML5 drag has no continuous
     position during the drag, and setPointerCapture keeps tracking even when
     the pointer leaves the pad. */
  const place = useCallback(
    (clientX: number, clientY: number) => {
      const pad = padRef.current;
      if (!pad) return;
      const r = pad.getBoundingClientRect();
      const nx = Math.round(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
      const ny = Math.round(Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100)));
      onChange({ ...block, copyX: nx, copyY: ny });
    },
    [block, onChange],
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-[12.5px] font-semibold">Videos</p>
        <p className="mt-1 text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
          The hero picks a cut from the screen shape and the theme, so there are four. Leave a slot
          empty to keep the current video. Paste a path such as /assets/hero/my-film.mp4
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {SLOTS.map((slot) => (
            <label key={slot.key} className="block">
              <span className="text-[11.5px]" style={{ color: "var(--vkt-text-muted)" }}>
                {slot.label}
              </span>
              <input
                className={INPUT + " mt-1 w-full"}
                style={inputStyle}
                value={block.films?.[slot.key] ?? ""}
                placeholder={slot.shipped}
                onChange={(e) =>
                  onChange({
                    ...block,
                    films: { ...(block.films ?? {}), [slot.key]: e.target.value.trim() },
                  })
                }
              />
            </label>
          ))}
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12.5px] font-semibold">Text position</p>
          {block.copyX !== undefined ? (
            <button
              type="button"
              className="text-[12px] underline"
              style={{ color: "var(--vkt-text-muted)" }}
              onClick={() => {
                const next = { ...block };
                delete next.copyX;
                delete next.copyY;
                delete next.copyAlign;
                onChange(next);
              }}
            >
              Reset to default
            </button>
          ) : null}
        </div>
        <p className="mt-1 text-[12px]" style={{ color: "var(--vkt-text-faint)" }}>
          Drag the marker to move the headline and buttons. Position is stored as a percentage, so
          it holds on every screen size.
        </p>

        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            place(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) place(e.clientX, e.clientY);
          }}
          className="relative mt-2 w-full cursor-crosshair overflow-hidden rounded-xl"
          style={{
            aspectRatio: "16 / 9",
            border: "1px solid var(--vkt-line)",
            backgroundImage: "url(/assets/hero/shot-hero-wide-dark.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center 62%",
            touchAction: "none",
          }}
          role="application"
          aria-label="Drag to position the hero text"
        >
          <div
            className="pointer-events-none absolute rounded-md px-2 py-1 text-[10px] font-semibold text-white"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: `translate(${
                block.copyAlign === "center" ? "-50%" : block.copyAlign === "right" ? "-100%" : "0"
              }, -50%)`,
              background: "var(--vkt-red)",
              whiteSpace: "nowrap",
            }}
          >
            Text here
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px]" style={{ color: "var(--vkt-text-muted)" }}>
            Align
          </span>
          {(["left", "center", "right"] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => onChange({ ...block, copyAlign: a, copyX: x, copyY: y })}
              className="rounded-full px-3 py-1.5 text-[12px] font-semibold capitalize"
              style={
                (block.copyAlign ?? "left") === a
                  ? { background: "var(--vkt-red)", color: "#fff" }
                  : { border: "1px solid var(--vkt-line)", color: "var(--vkt-text-muted)" }
              }
            >
              {a}
            </button>
          ))}
          <span className="ml-auto font-mono text-[11px]" style={{ color: "var(--vkt-text-faint)" }}>
            {x}% / {y}%
          </span>
        </div>
      </div>
    </div>
  );
}
