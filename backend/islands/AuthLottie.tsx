import { useEffect, useRef, useState } from "preact/hooks";

type Props = {
  src: string;
  autoplay?: boolean;
  loop?: boolean;
  class?: string;
  fallback?: string;
};

export default function AuthLottie(
  {
    src,
    autoplay = true,
    loop = true,
    class: cls = "",
    fallback = "/logo.png",
  }: Props,
) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [available, setAvailable] = useState(false);
  const [playerLoaded, setPlayerLoaded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Try to fetch the JSON to ensure it's present
    fetch(src, { method: "HEAD" }).then((res) => {
      if (res.ok) setAvailable(true);
      else setAvailable(false);
    }).catch(() => setAvailable(false));

    // Load lottie-player web component if not already present
    if (!(window as unknown as Record<string, unknown>).LottiePlayerLoaded) {
      const s = document.createElement("script");
      s.src =
        "https://unpkg.com/@lottiefiles/lottie-player@1.5.7/dist/lottie-player.js";
      s.async = true;
      s.onload = () => {
        (window as unknown as Record<string, unknown>).LottiePlayerLoaded =
          true;
        setPlayerLoaded(true);
      };
      s.onerror = () => setPlayerLoaded(false);
      document.head.appendChild(s);
    } else {
      setPlayerLoaded(true);
    }
  }, [src]);

  return (
    <div ref={ref} class={cls}>
      {available && playerLoaded
        ? (
          // @ts-ignore lottie-player is a custom web component
          <lottie-player
            src={src}
            background="transparent"
            speed="1"
            loop={loop}
            autoplay={autoplay}
            style="width:100%;height:100%;"
          />
        )
        : (
          <div class="w-full h-full flex items-center justify-center bg-background/0">
            <img
              src={fallback}
              alt="decor"
              class="w-40 h-40 object-contain opacity-90"
            />
          </div>
        )}
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
