import { useEffect, useRef } from "preact/hooks";

function ConstellationCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    type Star = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      baseAlpha: number;
      phase: number;
      speed: number;
    };
    let stars: Star[] = [];

    const resize = () => {
      const dpr = globalThis.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      init();
    };

    const init = () => {
      stars = [];
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      const count = Math.floor((w * h) / 3500);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 0.3 + 0.05;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: Math.random() * 2.2 + 0.4,
          baseAlpha: Math.random() * 0.5 + 0.15,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.008 + 0.003,
        });
      }
    };

    let t = 0;
    const MAX_DIST = 160;

    const draw = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);
      t += 0.016;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];

        // drift randomly
        s.x += s.vx;
        s.y += s.vy;

        // soft bounce off edges
        if (s.x < -10) s.x = w + 10;
        if (s.x > w + 10) s.x = -10;
        if (s.y < -10) s.y = h + 10;
        if (s.y > h + 10) s.y = -10;

        // random direction nudge
        s.vx += (Math.random() - 0.5) * 0.01;
        s.vy += (Math.random() - 0.5) * 0.01;
        // clamp speed
        const spd = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
        if (spd > 0.5) { s.vx *= 0.5 / spd; s.vy *= 0.5 / spd; }
        if (spd < 0.03) {
          const a = Math.random() * Math.PI * 2;
          s.vx = Math.cos(a) * 0.08;
          s.vy = Math.sin(a) * 0.08;
        }

        const alpha = s.baseAlpha *
          (0.6 + 0.4 * Math.sin(t * s.speed * 60 + s.phase));

        // draw lines between nearby stars
        for (let j = i + 1; j < stars.length; j++) {
          const s2 = stars[j];
          const dx = s.x - s2.x;
          const dy = s.y - s2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MAX_DIST) {
            const lineAlpha = (1 - dist / MAX_DIST) * 0.18 * alpha;
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(s2.x, s2.y);
            ctx.strokeStyle = `rgba(195, 148, 48, ${lineAlpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        // draw star dot
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(210, 165, 60, ${alpha})`;
        ctx.fill();

        // glow halo on bigger stars
        if (s.r > 1.4) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 210, 80, ${alpha * 0.1})`;
          ctx.fill();
        }
      }

      animId = requestAnimationFrame(draw);
    };

    globalThis.addEventListener("resize", resize);
    resize();
    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      globalThis.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} class="absolute inset-0 w-full h-full" />;
}

export default function HeroNetworkGraphic() {
  return (
    <div class="absolute inset-0 pointer-events-none select-none z-0 overflow-hidden">
      <ConstellationCanvas />
    </div>
  );
}
