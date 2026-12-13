"use client";

import { useMemo } from "react";

export type Bar = {
  id: number;
  x: number;
  z: number;
  /** Resting height in world units, 0.5 – 4.0 */
  h: number;
  /** True for the tallest 20% — these gain +2.0 during Growth Metrics. */
  top: boolean;
  /** Seconds to wait before this bar starts rising (50ms buckets). */
  delay: number;
  seed: number;
};

export type CityData = {
  bars: Bar[];
  connections: { a: [number, number, number]; b: [number, number, number] }[];
  /** Instance-id groups, one per insight chart. */
  groups: number[][];
  charts: ChartSeries[];
  metrics: { value: number; unit: string; label: string; decimals: number }[];
};

export type ChartSeries = {
  id: string;
  title: string;
  delta: string;
  negative: boolean;
  foot: [string, string];
  points: number[];
};

/** Deterministic PRNG so server and client agree, and the skyline is stable. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRID_SPAN = 60; // 60 x 60 world units, per the brief
const STAGGER_BUCKETS = 24; // 50ms per bucket => ~1.2s launch window
const STAGGER_STEP = 0.05;

function build(count: number): CityData {
  const rand = mulberry32(0x4ae615);
  const cols = Math.ceil(Math.sqrt(count));
  const spacing = GRID_SPAN / Math.max(cols - 1, 1);
  const half = GRID_SPAN / 2;
  const maxDist = Math.hypot(half, half);

  const bars: Bar[] = [];
  for (let i = 0; i < count; i += 1) {
    const cx = i % cols;
    const cz = Math.floor(i / cols);
    const x = -half + cx * spacing + (rand() - 0.5) * 0.24;
    const z = -half + cz * spacing + (rand() - 0.5) * 0.24;

    // Skew low so the skyline has a few towers rather than uniform spikes.
    const h = 0.5 + Math.pow(rand(), 2.1) * 3.5;
    const dist = Math.hypot(x, z) / maxDist;
    const bucket = Math.floor(dist * STAGGER_BUCKETS);
    const seed = rand();

    bars.push({
      id: i,
      x,
      z,
      h: Number(h.toFixed(3)),
      top: false,
      delay: Number((bucket * STAGGER_STEP).toFixed(3)),
      seed: Number(seed.toFixed(4)),
    });
  }

  // Tallest 20% => +2.0 units during Growth Metrics.
  const ranked = [...bars].sort((a, b) => b.h - a.h);
  const topCount = Math.max(1, Math.round(count * 0.2));
  for (let i = 0; i < topCount; i += 1) ranked[i].top = true;
  const topBars = ranked.slice(0, topCount);

  // Data lines between specific bars (TubeGeometry), skipping ones that would
  // cross the camera or double back on themselves.
  const connections: CityData["connections"] = [];
  const stride = Math.max(1, Math.floor(topCount / 12));
  for (let i = 0; i < 12; i += 1) {
    const a = topBars[(i * stride) % topCount];
    const b = topBars[(i * stride + stride + 3) % topCount];
    if (a.id === b.id) continue;
    const lift = 2.0; // drawn at post-growth height
    connections.push({
      a: [a.x, a.h + lift, a.z],
      b: [b.x, b.h + lift, b.z],
    });
  }

  // Three insight charts, each mapped onto a slice of the tallest bars so
  // hovering a chart lights up the matching part of the skyline.
  const groups: number[][] = [[], [], []];
  topBars.forEach((bar, index) => {
    groups[index % 3].push(bar.id);
  });

  const charts: ChartSeries[] = [
    {
      id: "momentum",
      title: "Copy-trade momentum",
      delta: "+18.4%",
      negative: false,
      foot: ["30D", "1,284 signals"],
      points: series(rand, 30, 0.42, 0.28),
    },
    {
      id: "drawdown",
      title: "Portfolio drawdown",
      delta: "-2.1%",
      negative: true,
      foot: ["30D", "max 4.8%"],
      points: series(rand, 30, 0.55, 0.2),
    },
    {
      id: "liquidity",
      title: "Liquidity depth",
      delta: "+9.7%",
      negative: false,
      foot: ["30D", "24 venues"],
      points: series(rand, 30, 0.36, 0.24),
    },
  ];

  const metrics = [
    { value: 40, unit: "ms", label: "Median signal latency", decimals: 0 },
    { value: 2.4, unit: "B", label: "Notional analysed daily", decimals: 1 },
    { value: 18.6, unit: "K", label: "Mirrored portfolios", decimals: 1 },
    { value: 99.98, unit: "%", label: "Execution uptime", decimals: 2 },
  ];

  return { bars, connections, groups, charts, metrics };
}

function series(
  rand: () => number,
  length: number,
  drift: number,
  volatility: number,
): number[] {
  const out: number[] = [];
  let v = 0.5;
  for (let i = 0; i < length; i += 1) {
    v += (rand() - 0.5) * volatility + drift / length;
    out.push(Number(Math.min(0.98, Math.max(0.06, v)).toFixed(4)));
  }
  return out;
}

/** Bar heights, skyline topology and connection graph. */
export function useCityData(count: number): CityData {
  return useMemo(() => build(count), [count]);
}
