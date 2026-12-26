import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { heroSources } from "@/lib/images";
export function HeroCarousel({ images }: { images: string[] }) {
  const slides = images.length ? images : ["/images/hero-1.jpg"];
  const [current, setCurrent] = useState(0),
    [paused, setPaused] = useState(false),
    [hover, setHover] = useState(false),
    [visible, setVisible] = useState(true);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const section = useRef<HTMLElement>(null);
  const n = slides.length,
    index = current % n;
  const go = (step: number) => setCurrent((i) => (i + n + step) % n);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setPaused(reduce.matches);
    motion();
    reduce.addEventListener("change", motion);
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    document.addEventListener("visibilitychange", update);
    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            update();
          })
        : null;
    if (section.current) observer?.observe(section.current);
    return () => {
      observer?.disconnect();
      reduce.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  useEffect(() => {
    if (!visible || paused || hover || n < 3) return;
    const timer = window.setTimeout(() => setCurrent((i) => (i + 1) % n), 6400);
    return () => window.clearTimeout(timer);
  }, [current, hover, n, paused, visible]);
  return (
    <section
      id="home"
      className="wrap hero"
      ref={section}
      aria-roledescription="carousel"
      aria-label="Store gallery"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div
        className={n === 1 ? "hero-pair hero-pair-single" : "hero-pair"}
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          touch.current = null;
          if (!start || n < 2) return;
          const t = e.changedTouches[0],
            dx = t.clientX - start.x;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(t.clientY - start.y))
            go(dx > 0 ? -1 : 1);
        }}
      >
        {(n === 1 ? [0] : [index, (index + 1) % n]).map((i) => {
          const src = slides[i];
          return (
            <div key={i + src} className="hero-tile">
              <img
                src={src}
                srcSet={heroSources(src)}
                sizes={
                  n === 1 ? "(max-width: 600px) 95vw, 576px" : "(max-width: 1220px) 48vw, 585px"
                }
                width="960"
                height="540"
                alt=""
                fetchPriority={i === index ? "high" : "auto"}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.hasAttribute("srcset")) img.removeAttribute("srcset");
                  else if (!img.src.endsWith("/images/hero-1.jpg")) img.src = "/images/hero-1.jpg";
                }}
              />
            </div>
          );
        })}
        {n > 2 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => go(-1)}
              className="hero-arrow left-3"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => go(1)}
              className="hero-arrow right-3"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
      </div>
      {n > 2 && (
        <div className="hero-controls">
          {slides.map((_, i) => (
            <button
              type="button"
              key={i}
              aria-label={"Show image " + (i + 1)}
              aria-current={i === index}
              onClick={() => setCurrent(i)}
            >
              <span />
            </button>
          ))}
          <button
            type="button"
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          </button>
        </div>
      )}
    </section>
  );
}
