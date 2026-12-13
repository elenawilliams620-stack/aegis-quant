"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/Reveal";

const InsightCharts = dynamic(() => import("@/components/Charts"), {
  ssr: false,
  loading: () => <ChartsSkeleton />,
});

function ChartsSkeleton() {
  return (
    <div className="insights-grid" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div className="chart-card" key={i}>
          <div className="chart-head">
            <span className="chart-title">&nbsp;</span>
          </div>
          <div className="chart-skeleton" />
          <div className="chart-foot">
            <span>30D</span>
            <span>loading</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MarketInsights() {
  const sectionRef = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  // Charts are below the fold: mount them on first approach, or once the
  // browser goes idle, so keyboard users tabbing from the top still meet the
  // chart panels in source order instead of skipping them.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    let idleId = 0;
    const mount = () => setNear(true);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          mount();
          io.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(el);

    const idle = window.requestIdleCallback?.bind(window);
    if (idle) {
      idleId = idle(mount, { timeout: 3000 });
    } else {
      idleId = window.setTimeout(mount, 1800);
    }

    return () => {
      io.disconnect();
      if (window.cancelIdleCallback) window.cancelIdleCallback(idleId);
      window.clearTimeout(idleId);
    };
  }, []);

  return (
    <section
      id="insights"
      className="section section--city"
      ref={sectionRef}
      aria-labelledby="insights-title"
    >
      <div className="shell">
        <Reveal>
          <div className="eyebrow-row">
            <span className="eyebrow-rule" aria-hidden="true" />
            <p className="label">03 — Market insights</p>
          </div>
          <h2 id="insights-title" className="h2">
            Read the market as a system.
          </h2>
        </Reveal>

        <Reveal delay={80}>
          <p className="lede" style={{ marginTop: 16 }}>
            Live factor decomposition across momentum, drawdown and liquidity.
            Hover or focus a panel and the matching towers light up behind you —
            the same data, in two dimensions.
          </p>
        </Reveal>

        {near ? <InsightCharts /> : <ChartsSkeleton />}

        <p className="insight-note" id="insight-hint">
          <span className="dot" aria-hidden="true" />
          <span className="lede" style={{ maxWidth: "62ch" }}>
            Charts refresh every 60 seconds from the execution ledger. Values
            shown are illustrative for this build.
          </span>
        </p>
      </div>
    </section>
  );
}
