import { ComponentChildren } from "preact";
import { useRef, useState } from "preact/hooks";

interface TiltCardProps {
  children: ComponentChildren;
  class?: string;
}

export default function TiltCard(props: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState(
    "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
  );
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Calculate rotation (-10 to 10 degrees)
    const rotateX = ((y / rect.height) - 0.5) * -15;
    const rotateY = ((x / rect.width) - 0.5) * 15;

    setTransform(
      `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
    );

    // Calculate glare position
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.15,
    });
  };

  const handleMouseLeave = () => {
    setTransform(
      "perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
    );
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      class={`relative transition-all duration-200 ease-out preserve-3d ${
        props.class || ""
      }`}
      style={{
        transform,
        transformStyle: "preserve-3d",
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Glare Effect */}
      <div
        class="absolute inset-0 pointer-events-none rounded-inherit z-10 transition-opacity duration-300"
        style={{
          opacity: glare.opacity,
          background:
            `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.8) 0%, transparent 60%)`,
          borderRadius: "inherit",
        }}
      />
      {/* Content wrapper pushed forward slightly in 3D space */}
      <div
        style={{ transform: "translateZ(20px)" }}
        class="w-full h-full rounded-inherit"
      >
        {props.children}
      </div>
    </div>
  );
}
