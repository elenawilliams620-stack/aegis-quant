/**
 * Single mutable source of truth shared between the DOM sections and the
 * WebGL scene. Deliberately *not* React state: the 3D loop reads these values
 * every frame, and re-rendering React at 60fps would defeat the point.
 */

export type CitySignals = {
  /** 0..1 — driven by the pinned Growth Metrics scrub. */
  growth: number;
  /** 0..1 — 1 while the Security & Trust section is active. */
  security: number;
  /** Global time multiplier. 0.5 in the footer ("calms by 50%"). */
  speed: number;
  /** Bar instance ids highlighted while a chart is hovered/focused. */
  highlight: Set<number>;
  /** Normalised pointer, -1..1 on both axes. */
  pointer: { x: number; y: number };
  /** True while the render loop is allowed to run (diagnostics). */
  running: boolean;
  /** Frames rendered (diagnostics, only counted with ?debug). */
  frame: number;
  /** Diagnostics enabled (`?debug` in the URL). */
  debug: boolean;
  /** Instance id under the pointer (raycast hover). */
  hoveredBar: number | null;
  mobile: boolean;
  reduced: boolean;
  webgl: boolean;
};

const DEBUG =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).has("debug");

export const signals: CitySignals = {
  growth: 0,
  security: 0,
  speed: 1,
  highlight: new Set<number>(),
  pointer: { x: 0, y: 0 },
  running: false,
  frame: 0,
  debug: DEBUG,
  hoveredBar: null,
  mobile: false,
  reduced: false,
  webgl: true,
};

/**
 * The brief's 400ms is the highlight *transition*. The renderer lerps the
 * per-instance highlight to its target with a ~400ms time constant, so the
 * set itself is held for as long as the chart is hovered and cleared on
 * pointerleave / blur. Applying it as a 400ms auto-expiry made the effect
 * vanish while the pointer was still resting on the chart.
 */
export const HIGHLIGHT_MS = 400;

export function setHighlight(ids: Iterable<number>): void {
  signals.highlight = new Set(ids);
  // A chart now owns the highlight; drop any stale raycaster target so one
  // leftover bar can't stay lit alongside the chart group.
  signals.hoveredBar = null;
}

export function clearHighlight(): void {
  signals.highlight.clear();
}

export function isHighlightLive(): boolean {
  return signals.highlight.size > 0;
}

// Diagnostics hook, opt-in via ?debug so production pages expose nothing.
if (typeof window !== "undefined" && DEBUG) {
  (window as unknown as { __AEGIS_SIGNALS__?: CitySignals }).__AEGIS_SIGNALS__ =
    signals;
}
