"use client";

import { useEffect, useState } from "react";

const LEVEL_COLOR: Record<string, string> = {
  "Very Low": "oklch(0.78 0.15 155)",
  Low: "oklch(0.8 0.15 105)",
  Moderate: "oklch(0.76 0.17 60)",
  High: "oklch(0.65 0.2 22)",
};

/** Radial dial showing the predicted probability, coloured by risk band. */
export function RiskDial({
  probability,
  level,
  threshold,
}: {
  probability: number;
  level: string;
  threshold: number;
}) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(probability);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      setShown(probability * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [probability]);

  const stroke = LEVEL_COLOR[level] ?? LEVEL_COLOR.Moderate;
  const r = 74;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(1, Math.max(0, shown));
  // Where the decision threshold sits on the ring, as a tick mark.
  const tickAngle = threshold * 360 - 90;

  return (
    <figure className="flex flex-col items-center">
      <svg
        viewBox="0 0 180 180"
        className="w-full max-w-[220px]"
        role="img"
        aria-label={`Predicted probability ${(probability * 100).toFixed(1)} percent, risk level ${level}`}
      >
        <g transform="rotate(-90 90 90)">
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke="oklch(0.28 0.018 265)"
            strokeWidth="14"
          />
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - pct)}
            style={{ transition: "stroke 240ms ease" }}
          />
        </g>

        {/* threshold tick */}
        <g transform={`rotate(${tickAngle} 90 90)`}>
          <line
            x1={90 + r - 10}
            y1="90"
            x2={90 + r + 10}
            y2="90"
            stroke="oklch(0.94 0.006 265)"
            strokeWidth="2"
            strokeDasharray="2 2"
          />
        </g>

        <text
          x="90"
          y="86"
          textAnchor="middle"
          className="fill-ink-100 font-semibold"
          style={{ fontSize: 34, fontVariantNumeric: "tabular-nums" }}
        >
          {(shown * 100).toFixed(0)}%
        </text>
        <text
          x="90"
          y="106"
          textAnchor="middle"
          className="fill-ink-500"
          style={{ fontSize: 11 }}
        >
          probability
        </text>
      </svg>
      <figcaption className="mt-1 text-sm font-medium" style={{ color: stroke }}>
        {level} risk
      </figcaption>
      <p className="mt-1 text-[11px] text-ink-500">
        dashed tick = {(threshold * 100).toFixed(0)}% decision threshold
      </p>
    </figure>
  );
}
