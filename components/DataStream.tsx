"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  z: number;
  len: number;
  drift: number;
};

/**
 * 300-particle "data stream" behind a portrait. Flow speed 0.02 (fraction of
 * height per second-ish), colour #3a7bff.
 *
 * Runs only while the element is on screen and the tab is visible; under
 * prefers-reduced-motion it paints a single static frame and stops.
 */
export default function DataStream({
  count = 300,
  speed = 0.02,
}: {
  count?: number;
  speed?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf = 0;
    let last = 0;
    let running = false;
    let visible = true;

    const seed = () => {
      particles = Array.from({ length: count }, () => ({
        x: Math.random(),
        y: Math.random(),
        z: 0.35 + Math.random() * 0.65,
        len: 0.02 + Math.random() * 0.09,
        drift: (Math.random() - 0.5) * 0.004,
      }));
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      draw(0);
    };

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!reduced && dt > 0) {
          p.y -= speed * dt * 0.55;
          p.x += p.drift * dt;
          if (p.y < -0.1) {
            p.y = 1.1;
            p.x = Math.random();
          }
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
        }

        const x = p.x * width;
        const y = p.y * height;
        const alpha = 0.1 + p.z * 0.34;

        ctx.strokeStyle = `rgba(58, 123, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = p.z * 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + p.len * height * 0.55);
        ctx.stroke();
      }
    };

    const loop = (now: number) => {
      if (!running) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      draw(dt);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduced || running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const onVisibility = () => {
      visible = !document.hidden;
      if (visible) start();
      else stop();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const inView = entries.some((e) => e.isIntersecting);
        if (inView && visible) start();
        else stop();
      },
      { rootMargin: "15% 0px" },
    );

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    if (reduced) {
      draw(0);
    } else {
      io.observe(canvas);
      document.addEventListener("visibilitychange", onVisibility);
    }

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      particles = [];
    };
  }, [count, speed]);

  return (
    <canvas
      ref={canvasRef}
      className="member-stream"
      aria-hidden="true"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
