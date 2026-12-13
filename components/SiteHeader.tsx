"use client";

import { useEffect, useState } from "react";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <div className="shell">
        <a className="brand" href="#top">
          <span className="brand-mark">AQ</span>{" "}
          <span className="brand-name">AEGIS QUANT</span>
        </a>

        <nav className="site-nav" aria-label="Primary">
          <a href="#metrics">Metrics</a>
          <a href="#insights">Insights</a>
          <a href="#security" data-optional="true">
            Security
          </a>
          <a href="#about">About</a>
          <a className="btn btn--primary btn--sm" href="#start">
            Start Investing
          </a>
        </nav>
      </div>
    </header>
  );
}
