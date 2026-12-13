"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { signals } from "@/lib/citySignals";

const METRICS = [
  { value: 40, unit: "ms", decimals: 0, label: "Median signal latency" },
  { value: 2.4, unit: "B", decimals: 1, label: "Notional analysed daily" },
  { value: 18.6, unit: "K", decimals: 1, label: "Mirrored portfolios" },
  { value: 99.98, unit: "%", decimals: 2, label: "Execution uptime" },
];

/**
 * 200vh pinned stage. Scroll progress 0→1 over the second viewport drives:
 *   • +2.0 units on the tallest 20% of bars
 *   • the 800ms easeOutCirc data lines
 *   • a 15° Y orbit of the camera
 * All of it lands in `signals.growth`, which the R3F frame loop reads.
 */
export function GrowthMetrics() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const panel = panelRef.current;
    if (!wrap || !panel) return;

    const counters = Array.from(
      panel.querySelectorAll<HTMLElement>("[data-count]"),
    );
    const settle = () => {
      counters.forEach((el) => {
        const value = Number(el.dataset.count ?? 0);
        const decimals = Number(el.dataset.decimals ?? 0);
        el.textContent = value.toFixed(decimals);
      });
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      settle();

      // No scroll-driven morph under reduced motion: show the finished state
      // while the section is on screen, and the resting city elsewhere.
      const io = new IntersectionObserver(
        (entries) => {
          signals.growth = entries.some((entry) => entry.isIntersecting) ? 1 : 0;
        },
        { threshold: 0.35 },
      );
      io.observe(wrap);

      return () => {
        io.disconnect();
        signals.growth = 0;
      };
    }

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrap,
        start: "top top",
        end: "bottom bottom",
        pin: panel,
        pinSpacing: false,
        anticipatePin: 1,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          signals.growth = self.progress;
        },
        onLeave: () => {
          signals.growth = 1;
        },
        onLeaveBack: () => {
          signals.growth = 0;
        },
      });

      counters.forEach((el) => {
        const target = Number(el.dataset.count ?? 0);
        const decimals = Number(el.dataset.decimals ?? 0);
        const box = { v: 0 };
        el.textContent = (0).toFixed(decimals);

        gsap.to(box, {
          v: target,
          duration: 1.4,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 94%", once: true },
          onUpdate: () => {
            el.textContent = box.v.toFixed(decimals);
          },
          onComplete: () => {
            el.textContent = target.toFixed(decimals);
          },
        });
      });
    }, wrap);

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
      signals.growth = 0;
    };
  }, []);

  return (
    <div className="growth" ref={wrapRef} id="metrics">
      <div className="growth-panel" ref={panelRef} data-city-visible>
        <div className="shell">
          <div className="growth-head">
            <div className="eyebrow-row">
              <span className="eyebrow-rule" aria-hidden="true" />
              <p className="label">02 — Growth metrics</p>
            </div>
            <h2 className="h2">Compounding is a system, not a streak.</h2>
            <p className="lede" style={{ marginTop: 14 }}>
              Every signal is measured, every fill is timestamped, and every
              number below is recomputed continuously from the same ledger your
              portfolio reads.
            </p>
          </div>

          <ul className="stats">
            {METRICS.map((metric) => (
              <li className="stat" key={metric.label}>
                <p className="stat-value mono-num">
                  <span data-count={metric.value} data-decimals={metric.decimals}>
                    {metric.value.toFixed(metric.decimals)}
                  </span>
                  <span className="unit">{metric.unit}</span>
                </p>
                <p className="stat-label">{metric.label}</p>
              </li>
            ))}
          </ul>

          <div className="growth-hint" aria-hidden="true">
            <span className="bar" />
            <span className="label">Scroll — the skyline builds as you go</span>
          </div>
        </div>
      </div>
    </div>
  );
}
