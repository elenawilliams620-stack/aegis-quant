# AEGIS QUANT

Single-page marketing site for a fictional quantitative wealth manager. The
hero is a React Three Fiber "data city": 1,000 instanced bars that rise into a
skyline, grow as you scroll, light up from chart hover, and seal into a single
block in the security section.

## Stack

- Next.js 16 (App Router, static prerender)
- React 19, React Three Fiber 9, three 0.187, Drei
- GSAP 3 + ScrollTrigger (pinned Growth Metrics)
- Tailwind CSS 4 (`@tailwindcss/postcss`) plus a token-based stylesheet
- Outfit / Inter / Space Mono via `next/font`

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm start
```

## Deploy

- Repository: <https://github.com/elenawilliams620-stack/aegis-quant>
- Production: <https://aegis-quant-omega.vercel.app> (Vercel team `elena-d84d`)
- The build is fully static; no runtime environment variables are required.
- `metadataBase` resolves from `NEXT_PUBLIC_SITE_URL`, then Vercel's
  `VERCEL_PROJECT_PRODUCTION_URL`, then the production URL above. Set
  `NEXT_PUBLIC_SITE_URL` and redeploy when a custom domain is attached.
- A custom domain was not purchased; names checked were `aegisquant.io`,
  `aegisquant.co`, `aegisquant.ai`, and `getaegisquant.com` (all unregistered),
  while `aegisquant.com` / `.net` / `.app` / `.dev` were taken. The CTA address
  `desk@aegisquant.example` is a reserved-name placeholder to update with the
  real inbox.

## Layout

| Path | Purpose |
| --- | --- |
| `app/page.tsx` | Section composition, layer order, skip link |
| `app/globals.css` | Tokens, layout, scrim, responsive + reduced-motion rules |
| `components/DataCity/` | Canvas shell, instanced city, camera, raycast, shaders |
| `components/DataCity/shaders/` | GLSL: bar vertex/fragment, tube, backdrop, simplex noise |
| `hooks/useCityData.ts` | Deterministic skyline, connections, chart groups, metrics |
| `lib/citySignals.ts` | Mutable signal bus between DOM sections and the frame loop |
| `components/sections/` | Hero, Growth Metrics, Market Insights, Security, About, CTA, Footer |
| `components/Charts.tsx` | Lazily mounted SVG charts; hover/focus drives bar highlights |
| `components/DataStream.tsx` | 300-particle canvas streams in the team portraits |

The canvas is a fixed, `aria-hidden`, pointer-transparent layer at `z-0`; all
content sits above it in `.page-layer`. It pauses via `frameloop="never"` when
no `[data-city-visible]` section is in view or the tab is hidden, caps DPR at
1.75, and renders a static gradient if WebGL is unavailable.

## Intentional deviations from the brief

1. **TAA → MSAA.** `@react-three/postprocessing` 3.2.2 does not export a TAA
   effect. The renderer uses `antialias: true` (MSAA) plus a DPR cap of 1.75.
2. **Edge-glow formula.** The brief's
   `step(0.01, 1.0 - distance(vUv.xy, vec2(0.5)))` is constant `1.0` (UV
   distance never exceeds ~0.708), so it cannot draw an edge. `barFragment.ts`
   uses an inset-edge mask in the same accent colour and documents why.
3. **50 ms stagger.** Applied literally, 1,000 bars would take 50 s to launch.
   Bars are grouped into 24 centre-out buckets of 50 ms (~1.2 s launch window)
   while each bar still rises over 1.8 s with easeOutCubic.
4. **"Volumetric" fog.** Implemented as a depth + simplex-noise term in the bar
   shader plus a noise backdrop plane, not raymarching — the brief's density
   (0.03) is preserved. Disabled under 768 px.
5. **Extra conversion band.** A small `#start` section between About and the
   footer gives both "Start Investing" CTAs a real destination. Remove
   `StartInvesting` from `app/page.tsx` if the section list must be exactly the
   six named in the brief.
6. **Highlight timing.** The 400 ms is treated as the highlight transition
   (exponential lerp), not a 400 ms auto-expiry, so bars stay lit while a chart
   is hovered or focused.

## Accessibility & performance checks

With a production server on port 3100 (`npx next start -p 3100`):

```bash
node scripts/qa-check.mjs     # signals, keyboard order, fallback, reduced motion, screenshots
node scripts/a11y-check.mjs   # axe-core WCAG 2.1 A/AA + best practice, CLS/LCP
node scripts/lcp-check.mjs    # first-load LCP element and paint timeline
```

Latest results: axe reports **0 violations**, initial-viewport CLS **0**,
first-load LCP **~0.8 s** (software WebGL, local static server), no horizontal
overflow at 390 px, reduced-motion final states render with `animation: none`,
and the WebGL fallback replaces the canvas with a static gradient.

Screenshots are written to `shots/` (git-ignored) and are only for local
verification. Puppeteer and axe-core are dev-only; `npm i -D puppeteer axe-core`
restores them if removed before deployment.

## Credit

The footer includes the required visible credit link, “Motion by AnimatedWebs”,
pointing at
`https://animatedwebs.com/templates/ascendflow-data-city-hero?ref=credit`.
Keep it visible on any published build.
