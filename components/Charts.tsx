"use client";

import { useEffect, useMemo, useState } from "react";
import { useCityData } from "@/hooks/useCityData";
import { clearHighlight, setHighlight } from "@/lib/citySignals";

/** Charts are the only DOM surface that can talk back to the city. */
export default function InsightCharts() {
  const [count, setCount] = useState(1000);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setCount(mq.matches ? 500 : 1000);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const { charts, groups } = useCityData(count);

  const activate = (index: number, id: string) => {
    const group = groups[index] ?? [];
    if (group.length) setHighlight(group);
    setActive(id);
  };

  const release = () => {
    clearHighlight();
    setActive(null);
  };

  return (
    <div className="insights-grid">
      {charts.map((chart, index) => (
        <figure
          key={chart.id}
          className="chart-card"
          data-active={active === chart.id}
          tabIndex={0}
          aria-describedby="insight-hint"
          onPointerEnter={() => activate(index, chart.id)}
          onPointerLeave={release}
          onFocus={() => activate(index, chart.id)}
          onBlur={release}
        >
          <div className="chart-head">
            <h3 className="chart-title">{chart.title}</h3>
            <span className="chart-delta" data-neg={chart.negative}>
              {chart.delta}
            </span>
          </div>
          <ChartSvg chart={chart} dim={active !== null && active !== chart.id} />
          <div className="chart-foot">
            <span>{chart.foot[0]}</span>
            <span>{chart.foot[1]}</span>
          </div>
        </figure>
      ))}
    </div>
  );
}

function ChartSvg({
  chart,
  dim,
}: {
  chart: { id: string; title: string; points: number[] };
  dim: boolean;
}) {
  const { line, area, last } = useMemo(() => {
    const n = chart.points.length;
    const coords = chart.points.map((v, i) => {
      const x = 10 + (i / (n - 1)) * 300;
      const y = 118 - v * 100;
      return [Number(x.toFixed(2)), Number(y.toFixed(2))] as const;
    });
    const path = coords
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`)
      .join(" ");
    return {
      line: path,
      area: `${path} L310 124 L10 124 Z`,
      last: coords[coords.length - 1],
    };
  }, [chart.points]);

  return (
    <svg
      viewBox="0 0 320 130"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${chart.title}, 30 day trend`}
      style={{
        width: "100%",
        height: 132,
        opacity: dim ? 0.45 : 1,
        transition: "opacity 200ms ease",
      }}
    >
      <defs>
        <linearGradient id={`fill-${chart.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3a7bff" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#3a7bff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1="10"
          x2="310"
          y1={10 + t * 108}
          y2={10 + t * 108}
          stroke="rgba(26,32,44,0.12)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      ))}

      <path d={area} fill={`url(#fill-${chart.id})`} />
      <path
        d={line}
        fill="none"
        stroke="#1f57d6"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last[0]} cy={last[1]} r="2.6" fill="#046b58" />
    </svg>
  );
}
