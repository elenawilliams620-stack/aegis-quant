"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/Reveal";
import { signals } from "@/lib/citySignals";

const CONTROLS = [
  {
    title: "Segregated custody",
    body: "Client assets sit with regulated custodians. AEGIS QUANT never holds withdrawal authority over your principal.",
  },
  {
    title: "Deterministic execution",
    body: "Every order is replayable from the ledger: signal, size, venue, ack and fill, to the millisecond.",
  },
  {
    title: "Independent audit",
    body: "Quarterly attestation of reserves and strategy limits, published in full rather than summarised.",
  },
  {
    title: "Hard risk ceilings",
    body: "Per-strategy drawdown gates and exposure caps are enforced pre-trade, not monitored after the fact.",
  },
];

export function Security() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        const on = entries.some(
          (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.28,
        );
        setActive(on);
        signals.security = on ? 1 : 0;
      },
      { threshold: [0, 0.28, 0.55] },
    );

    io.observe(el);
    return () => {
      io.disconnect();
      signals.security = 0;
    };
  }, []);

  return (
    <section
      id="security"
      ref={ref}
      className="section security"
      data-active={active}
      data-city-visible
      aria-labelledby="security-title"
    >
      <div className="shell">
        <div className="security-grid">
          <div>
            <Reveal>
              <div className="eyebrow-row">
                <span className="eyebrow-rule" aria-hidden="true" />
                <p className="label">04 — Security &amp; trust</p>
              </div>
              <h2 id="security-title" className="h2">
                When the market moves, the structure holds.
              </h2>
              <p className="lede" style={{ marginTop: 14 }}>
                The city behind this section locks into a single block while you
                read: no gaps, no drift, nothing left to interpretation. That is
                the shape of our controls.
              </p>
            </Reveal>

            <Reveal delay={80}>
              <ul className="trust-list" style={{ marginTop: 30 }}>
                {CONTROLS.map((item, index) => (
                  <li className="trust-item" key={item.title}>
                    <span className="idx mono-num" aria-hidden="true">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={140} className="seal">
            <div className="seal-plate" aria-hidden="true">
              {Array.from({ length: 16 }, (_, i) => (
                <span className="seal-cell" key={i} />
              ))}
            </div>
            <div className="seal-caption">
              <span className="label">State: sealed</span>
              <span className="label mono-num">4.0 / 4.0</span>
            </div>
            <p className="lede" style={{ marginTop: 12, fontSize: 14 }}>
              Exposure ceilings, custody separation and pre-trade risk gates —
              verified continuously, published quarterly.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
