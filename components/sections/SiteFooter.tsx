"use client";

import { useEffect, useRef } from "react";
import { signals } from "@/lib/citySignals";

const PLATFORM = [
  { label: "Copy trading", href: "#metrics" },
  { label: "Market insights", href: "#insights" },
  { label: "Security & trust", href: "#security" },
  { label: "About us", href: "#about" },
];

const LEGAL = [
  { label: "Terms of service", href: "#" },
  { label: "Privacy policy", href: "#" },
  { label: "Risk disclosures", href: "#" },
  { label: "Form ADV", href: "#" },
];

export function SiteFooter() {
  const ref = useRef<HTMLElement>(null);

  // The brief: the city "calms, reducing speed by 50%" in the footer.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const inView = entries.some((e) => e.isIntersecting);
        signals.speed = inView ? 0.5 : 1;
      },
      { threshold: 0.18 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      signals.speed = 1;
    };
  }, []);

  return (
    <footer className="site-footer" ref={ref}>
      <div className="shell">
        <div className="footer-top">
          <div className="footer-brand">
            <a className="brand" href="#top">
              <span className="brand-mark">AQ</span>{" "}
              <span className="brand-name" style={{ color: "#e7ecf3" }}>
                AEGIS QUANT
              </span>
            </a>
            <p>
              High-speed copy trading, auditable data analysis and transparent
              wealth management. London · Singapore · New York.
            </p>
          </div>

          <nav className="footer-col" aria-labelledby="footer-platform">
            <h2 id="footer-platform">Platform</h2>
            <ul>
              {PLATFORM.map((item) => (
                <li key={item.label}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-labelledby="footer-legal">
            <h2 id="footer-legal">Legal</h2>
            <ul>
              {LEGAL.map((item) => (
                <li key={item.label}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>© 2026 AEGIS QUANT Ltd. All rights reserved.</p>
          <p className="credit">
            <a href="https://animatedwebs.com/templates/ascendflow-data-city-hero?ref=credit">
              Motion by AnimatedWebs
            </a>
          </p>
        </div>

        <p className="disclaimer">
          AEGIS QUANT is an illustrative product concept. Figures, performance
          and team details on this page are placeholders for demonstration and
          do not describe a live investment service. Nothing here is investment
          advice. Trading involves substantial risk of loss.
        </p>
      </div>
    </footer>
  );
}
