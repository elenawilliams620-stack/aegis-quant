"use client";
/* eslint-disable react-hooks/set-state-in-effect --
 * Capability and media-query detection can only run on the client, and the
 * first paint must show the same markup on the server. The mount-time
 * setState calls below are the one-time handoff from SSR to measured state. */

import { Canvas } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { signals } from "@/lib/citySignals";
import { City } from "./City";

/**
 * Full-viewport WebGL layer that sits behind the whole document.
 *
 * - Decorative only: aria-hidden, pointer-events: none, never focusable.
 * - Pauses when every section that uses the city is out of view, and when the
 *   tab is hidden (frameloop -> "never").
 * - Caps devicePixelRatio at 1.75 so a 3x phone screen doesn't render 9x the
 *   pixels for a background.
 * - Falls back to a static gradient if WebGL is unavailable.
 */
export default function DataCity() {
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    setMobile(narrow.matches);
    setReduced(motion.matches);

    let supported = false;
    try {
      const probe = document.createElement("canvas");
      supported = Boolean(
        probe.getContext("webgl2") || probe.getContext("webgl"),
      );
    } catch {
      supported = false;
    }
    setWebgl(supported);
    setReady(true);

    const onNarrow = () => setMobile(narrow.matches);
    const onMotion = () => setReduced(motion.matches);
    const onVisibility = () => setTabVisible(!document.hidden);

    narrow.addEventListener("change", onNarrow);
    motion.addEventListener("change", onMotion);
    document.addEventListener("visibilitychange", onVisibility);

    // The canvas is position:fixed, so "off-screen" means "covered by an
    // opaque section". We treat the sections that opt in via
    // data-city-visible as the ones that need a running render loop.
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>("[data-city-visible]"),
    );
    const visible = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setOnScreen(visible.size > 0);
      },
      { rootMargin: "10% 0px 10% 0px", threshold: 0 },
    );
    nodes.forEach((node) => io.observe(node));

    return () => {
      narrow.removeEventListener("change", onNarrow);
      motion.removeEventListener("change", onMotion);
      document.removeEventListener("visibilitychange", onVisibility);
      io.disconnect();
    };
  }, []);

  const running = onScreen && tabVisible && !reduced;

  useEffect(() => {
    signals.running = running;
  }, [running]);

  if (!ready) return null;

  if (!webgl) {
    return <div className="city-fallback" aria-hidden="true" />;
  }

  return (
    <div className="city-stage" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={reduced ? "demand" : running ? "always" : "never"}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        camera={{ fov: 42, near: 0.1, far: 220, position: [0, 12.6, 29] }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        style={{ pointerEvents: "none" }}
      >
        <City
          key={mobile ? "m" : "d"}
          count={mobile ? 500 : 1000}
          mobile={mobile}
          reduced={reduced}
        />
      </Canvas>
    </div>
  );
}
