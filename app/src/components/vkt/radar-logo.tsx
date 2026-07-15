/* Hero radar logo: the real VKT logo PNG as centerpiece, with an SVG ring
 * that draws itself on load, a rotating radar "scan" sweep, and expanding
 * signal ping rings. Reduced-motion: everything static, fully visible. */
import { useEffect, useRef, useState } from "react";

export function RadarLogo({ size = 300 }: { size?: number }) {
  const ringRef = useRef<SVGCircleElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(r);
    if (r) {
      setDrawn(true);
      return;
    }
    // draw the ring via stroke-dashoffset, then reveal sweeps
    const ring = ringRef.current;
    if (!ring) return;
    const len = ring.getTotalLength();
    ring.style.strokeDasharray = `${len}`;
    ring.style.strokeDashoffset = `${len}`;
    ring.getBoundingClientRect(); // force layout
    ring.style.transition = "stroke-dashoffset 1.6s cubic-bezier(0.65,0,0.35,1)";
    ring.style.strokeDashoffset = "0";
    const t = setTimeout(() => setDrawn(true), 1500);
    return () => clearTimeout(t);
  }, []);

  const showMotion = drawn && !reduced;

  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
      aria-label="VKT Services logo"
      role="img"
    >
      {/* soft red aura behind everything */}
      <div
        className="absolute inset-[-30%] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(176,30,36,0.28) 0%, rgba(176,30,36,0.08) 45%, transparent 70%)",
          filter: "blur(6px)",
        }}
        aria-hidden="true"
      />

      {/* expanding ping rings */}
      {showMotion && (
        <>
          <span
            className="absolute inset-0 rounded-full border"
            style={{
              borderColor: "rgba(224,58,65,0.5)",
              animation: "ping-ring 3.2s cubic-bezier(0,0,0.2,1) infinite",
            }}
            aria-hidden="true"
          />
          <span
            className="absolute inset-0 rounded-full border"
            style={{
              borderColor: "rgba(224,58,65,0.35)",
              animation: "ping-ring 3.2s cubic-bezier(0,0,0.2,1) 1.6s infinite",
            }}
            aria-hidden="true"
          />
        </>
      )}

      {/* the real logo */}
      <img
        src="/assets/vkt-logo.png"
        alt=""
        width={size}
        height={size}
        className="relative z-10 h-full w-full object-contain drop-shadow-[0_0_24px_rgba(176,30,36,0.45)]"
        style={{
          opacity: drawn ? 1 : 0,
          transform: drawn ? "scale(1)" : "scale(0.92)",
          transition: reduced
            ? "none"
            : "opacity 0.9s ease 0.55s, transform 1.1s cubic-bezier(0.22,1,0.36,1) 0.55s",
        }}
        draggable={false}
      />

      {/* self-drawing outer ring + radar sweep overlay */}
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-[-7%] z-20 h-[114%] w-[114%]"
        fill="none"
        aria-hidden="true"
      >
        <circle
          ref={ringRef}
          cx="100"
          cy="100"
          r="96"
          stroke="#b01e24"
          strokeWidth="1.5"
          strokeLinecap="round"
          transform="rotate(-90 100 100)"
          opacity="0.9"
        />
        {/* tick marks */}
        <g stroke="rgba(176,30,36,0.55)" strokeWidth="1">
          {Array.from({ length: 24 }).map((_, i) => {
            const a = (i / 24) * Math.PI * 2;
            const x1 = 100 + Math.cos(a) * 92;
            const y1 = 100 + Math.sin(a) * 92;
            const x2 = 100 + Math.cos(a) * (i % 6 === 0 ? 86 : 89);
            const y2 = 100 + Math.sin(a) * (i % 6 === 0 ? 86 : 89);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
        {/* radar sweep — conic wedge rotating */}
        {showMotion && (
          <g
            style={{
              transformOrigin: "100px 100px",
              animation: "radar-spin 4.5s linear infinite",
            }}
          >
            <path
              d="M100,100 L100,4 A96,96 0 0,1 148,16.6 Z"
              fill="url(#sweepGrad)"
              opacity="0.55"
            />
          </g>
        )}
        <defs>
          <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e03a41" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#e03a41" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

