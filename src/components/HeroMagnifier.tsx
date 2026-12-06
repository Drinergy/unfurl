"use client";

import { useEffect, useRef, useState } from "react";

interface HeroMagnifierProps {
  children: React.ReactNode;
  className?: string;
}

const LENS_SIZE = 112;
const LENS_RADIUS = LENS_SIZE / 2;
const MAX_ZOOM = 1.22;
const DURATION_MS = 3100;

interface LensState {
  cx: number;
  cy: number;
  width: number;
  height: number;
  opacity: number;
  scale: number;
  zoom: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * First-load optical magnifying-glass sweep over the Hero headline & intro.
 * Uses a clipped, scaled projection inside the glass lens so text magnifies
 * smoothly with zero layout shift, then unmounts cleanly after one pass.
 */
export function HeroMagnifier({ children, className = "" }: HeroMagnifierProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [lens, setLens] = useState<LensState | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / DURATION_MS);

      const rect = el.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      if (width < 200 || height < 40) {
        setLens(null);
        return;
      }

      // Organic inspection path across headline -> subtitle -> intro -> gentle lift-off
      let nx: number;
      let ny: number;

      if (p < 0.42) {
        // Sweep left-to-right across the first headline line
        const t = easeInOutCubic(p / 0.42);
        nx = lerp(0.18, 0.82, t);
        ny = lerp(0.28, 0.3, t) - Math.sin(t * Math.PI) * 0.06;
      } else if (p < 0.77) {
        // Dip down and sweep across the second headline line
        const t = easeInOutCubic((p - 0.42) / 0.35);
        nx = lerp(0.82, 0.36, t);
        ny = lerp(0.3, 0.74, t) + Math.sin(t * Math.PI) * 0.05;
      } else {
        // Gentle lift-off drift as the glass moves away from the page
        const t = easeInOutCubic((p - 0.77) / 0.23);
        nx = lerp(0.36, 0.44, t);
        ny = lerp(0.74, 0.62, t);
      }

      // Smooth fade-in, optical zoom settle, and lift-off fade-out
      let opacity = 1;
      let scale = 1;
      let zoom = MAX_ZOOM;
      if (p < 0.1) {
        const t = easeInOutCubic(p / 0.1);
        opacity = t;
        scale = lerp(0.84, 1, t);
        zoom = lerp(1.04, MAX_ZOOM, t);
      } else if (p > 0.77) {
        const t = easeInOutCubic((p - 0.77) / 0.23);
        opacity = 1 - t;
        scale = lerp(1, 0.8, t);
        zoom = lerp(MAX_ZOOM, 1, t);
      }

      setLens({
        cx: nx * width,
        cy: ny * height,
        width,
        height,
        opacity,
        scale,
        zoom,
      });

      if (p < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setLens(null);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {children}

      {lens && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform"
          style={{
            width: LENS_SIZE,
            height: LENS_SIZE,
            opacity: lens.opacity,
            transform: `translate3d(${lens.cx - LENS_RADIUS}px, ${lens.cy - LENS_RADIUS}px, 0) scale(${lens.scale})`,
          }}
        >
          {/* Circular optical lens */}
          <div className="relative h-full w-full overflow-hidden rounded-full border-2 border-[#09090B]/80 bg-white/92 shadow-xl shadow-black/10 ring-1 ring-black/10 dark:border-zinc-200/80 dark:bg-[#09090B]/92 dark:shadow-black/50 dark:ring-white/15">
            {/* Magnified projection of the exact hero copy */}
            <div
              className="pointer-events-none absolute left-0 top-0 select-none"
              style={{
                width: lens.width,
                height: lens.height,
                transformOrigin: "0 0",
                transform: `translate3d(${LENS_RADIUS - lens.cx * lens.zoom}px, ${LENS_RADIUS - lens.cy * lens.zoom}px, 0) scale(${lens.zoom})`,
              }}
            >
              {children}
            </div>

            {/* Subtle glass specular sheen */}
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.06) 42%, transparent 60%)",
              }}
            />
          </div>

          {/* Magnifying glass handle */}
          <div
            className="absolute -bottom-6 -right-5 h-3 w-10 origin-left rotate-45 rounded-full bg-[#09090B] shadow-md dark:bg-zinc-200"
            style={{
              left: LENS_SIZE * 0.82,
              top: LENS_SIZE * 0.82,
            }}
          />
        </div>
      )}
    </div>
  );
}
