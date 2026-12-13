import DataCity from "@/components/DataCity";
import { SiteHeader } from "@/components/SiteHeader";
import { About } from "@/components/sections/About";
import { GrowthMetrics } from "@/components/sections/GrowthMetrics";
import { Hero } from "@/components/sections/Hero";
import { MarketInsights } from "@/components/sections/MarketInsights";
import { Security } from "@/components/sections/Security";
import { SiteFooter } from "@/components/sections/SiteFooter";
import { StartInvesting } from "@/components/sections/StartInvesting";

/**
 * AEGIS QUANT — single page.
 *
 * Layer order matters: the WebGL city is a fixed, aria-hidden layer at z-0;
 * every piece of real content lives above it in `.page-layer` at z-1.
 */
export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <DataCity />

      <div className="page-layer">
        <SiteHeader />

        <main id="main" tabIndex={-1}>
          <Hero />
          <GrowthMetrics />
          <MarketInsights />
          <Security />
          <About />
          <StartInvesting />
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
