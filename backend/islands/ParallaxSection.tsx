import { useEffect, useRef } from "preact/hooks";
import type { ComponentChildren } from "preact";

interface ParallaxSectionProps {
  children: ComponentChildren;
  /** Speed factor: 0 = static, 0.5 = half speed, 1 = full parallax. Default 0.3 */
  speed?: number;
  /** Direction: vertical (default) or horizontal */
  direction?: "vertical" | "horizontal";
  /** Optional CSS class for the outer wrapper */
  class?: string;
  /** Enable on mobile devices (default: false for performance) */
  mobile?: boolean;
}

/**
 * ParallaxSection — Scroll-driven parallax container.
 * Uses requestAnimationFrame for smooth 60fps performance.
 * Content moves at a different speed than the scroll, creating depth.
 */
export default function ParallaxSection({
  children,
  speed = 0.3,
  direction = "vertical",
  class: className = "",
  mobile = false,
}: ParallaxSectionProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Skip parallax on mobile for performance (unless explicitly enabled)
    const isMobile = window.matchMedia("(max-width: 768px)").matches;
    if (isMobile && !mobile) return;

    // Skip if user prefers reduced motion
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) return;

    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const rect = el.getBoundingClientRect();
          const windowHeight = window.innerHeight;
          const elementCenter = rect.top + rect.height / 2;
          const distFromCenter = elementCenter - windowHeight / 2;

          // Normalize: -1 (below viewport) to 1 (above viewport)
          const normalizedDist = distFromCenter / (windowHeight / 2);

          // Clamp to avoid extreme values
          const clamped = Math.max(-1, Math.min(1, normalizedDist));
          const offset = clamped * speed * 100;

          if (direction === "vertical") {
            el.style.transform = `translate3d(0, ${offset}px, 0)`;
          } else {
            el.style.transform = `translate3d(${offset}px, 0, 0)`;
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // Initial position

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, [speed, direction, mobile]);

  return (
    <div
      ref={ref}
      class={className}
      style={{ willChange: "transform", transition: "transform 0.1s linear" }}
    >
      {children}
    </div>
  );
}
