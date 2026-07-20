import { useEffect, useRef, useState } from "preact/hooks";
import { ComponentChildren } from "preact";

interface ScrollRevealProps {
  children: ComponentChildren;
  animation?:
    | "fade-in"
    | "slide-up"
    | "slide-left"
    | "slide-right"
    | "scale-up";
  delay?: number;
  duration?: number;
  class?: string;
  threshold?: number;
}

export default function ScrollReveal({
  children,
  animation = "slide-up",
  delay = 0,
  duration = 700,
  class: className = "",
  threshold = 0.1,
}: ScrollRevealProps) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (ref.current) observer.unobserve(ref.current);
        }
      },
      {
        threshold,
      },
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => {
      if (ref.current) observer.unobserve(ref.current);
    };
  }, [threshold]);

  // Base styles before animation
  let baseStyle = "opacity-0 transform transition-all ease-out";
  switch (animation) {
    case "slide-up":
      baseStyle += " translate-y-12";
      break;
    case "slide-left":
      baseStyle += " translate-x-12";
      break;
    case "slide-right":
      baseStyle += " -translate-x-12";
      break;
    case "scale-up":
      baseStyle += " scale-95";
      break;
    case "fade-in":
    default:
      break;
  }

  // Active styles when visible
  const activeStyle = isVisible
    ? "opacity-100 translate-y-0 translate-x-0 scale-100"
    : "";

  return (
    <div
      ref={ref}
      class={`${baseStyle} ${activeStyle} ${className}`}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
