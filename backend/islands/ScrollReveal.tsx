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

  const hiddenStyle: Record<string, string> = {
    opacity: "0",
    transform: "",
    visibility: "hidden",
  };

  const visibleStyle: Record<string, string> = {
    opacity: "1",
    transform: "none",
    visibility: "visible",
  };

  switch (animation) {
    case "slide-up":
      hiddenStyle.transform = "translateY(24px)";
      break;
    case "slide-left":
      hiddenStyle.transform = "translateX(24px)";
      break;
    case "slide-right":
      hiddenStyle.transform = "translateX(-24px)";
      break;
    case "scale-up":
      hiddenStyle.transform = "scale(0.96)";
      break;
    case "fade-in":
    default:
      hiddenStyle.transform = "none";
      break;
  }

  const combinedStyle = {
    transitionProperty: "opacity, transform",
    transitionDuration: `${duration}ms`,
    transitionDelay: `${delay}ms`,
    transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
    willChange: "opacity, transform",
    ...(!isVisible ? hiddenStyle : visibleStyle),
  };

  return (
    <div
      ref={ref}
      class={`transition-all ease-out ${className}`}
      style={combinedStyle}
    >
      {children}
    </div>
  );
}
