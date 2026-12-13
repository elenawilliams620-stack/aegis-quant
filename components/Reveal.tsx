"use client";

import { useEffect, useRef } from "react";

/**
 * One-shot entrance animation. Adds `.is-in` the first time the element
 * intersects the viewport; never re-runs (the brief asks for once-only).
 * Stagger is applied by passing `delay` (60–90ms per sibling).
 * Under prefers-reduced-motion the CSS already forces the final state.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section" | "article" | "header" | "figure";
}) {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("is-in");
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ref={ref as any}
      className={className}
      data-reveal=""
      style={{ ["--reveal-delay" as string]: `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
}
