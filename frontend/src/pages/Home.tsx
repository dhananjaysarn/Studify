import { useEffect, useRef, useState } from "react";
import HeroSection from "../components/home/HeroSection";
import FeaturesSection from "../components/home/FeaturesSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import ProductDemoSection from "../components/home/ProductDemoSection";
import JourneySection from "../components/home/JourneySection";
import ReviewsSection from "../components/home/ReviewsSection";
import FinalCtaSection from "../components/home/FinalCtaSection";
import { reviewsService, type ReviewItem } from "../services/reviewsService";

export default function Home() {
  const [featuredReviews, setFeaturedReviews] = useState<ReviewItem[]>([]);
  const heroRef = useRef<HTMLDivElement>(null);
  const parallaxLayerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    reviewsService.getReviews().then((items) => {
      setFeaturedReviews(items.slice(0, 3));
    });
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const parallaxLayer = parallaxLayerRef.current;

    if (
      !hero ||
      !parallaxLayer ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const clamp = (value: number) => Math.max(-1, Math.min(1, value));
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let isVisible = false;
    let frameId: number | null = null;
    let lastFrameTime = 0;

    const stopAnimation = () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      lastFrameTime = 0;
    };

    const animate = (time: number) => {
      frameId = null;
      if (!isVisible) return;

      const elapsed = lastFrameTime === 0 ? 1000 / 60 : Math.min(time - lastFrameTime, 50);
      lastFrameTime = time;
      const smoothing = 1 - Math.pow(1 - 0.06, elapsed / (1000 / 60));
      current.x += (target.x - current.x) * smoothing;
      current.y += (target.y - current.y) * smoothing;

      const isSettled =
        Math.abs(target.x - current.x) < 0.001 && Math.abs(target.y - current.y) < 0.001;
      if (isSettled) {
        current.x = target.x;
        current.y = target.y;
      }

      parallaxLayer.style.transform =
        `translate3d(${current.x * 28}px, ${current.y * 24}px, 0) ` +
        `rotateX(${-current.y * 3.5}deg) rotateY(${current.x * 3.5}deg) scale(1.14)`;
      hero.style.setProperty("--px", `${current.x * 28}px`);
      hero.style.setProperty("--py", `${current.y * 24}px`);

      if (!isSettled) {
        frameId = window.requestAnimationFrame(animate);
      } else {
        lastFrameTime = 0;
      }
    };

    const startAnimation = () => {
      if (isVisible && frameId === null) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    const resetTarget = () => {
      target.x = 0;
      target.y = 0;
      startAnimation();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !hero.contains(event.target)) {
        resetTarget();
        return;
      }
      if (window.innerWidth === 0 || window.innerHeight === 0) return;
      target.x = clamp((event.clientX / window.innerWidth) * 2 - 1);
      target.y = clamp((event.clientY / window.innerHeight) * 2 - 1);
      startAnimation();
    };

    const handlePointerOut = (event: PointerEvent) => {
      if (!(event.relatedTarget instanceof Node) || !hero.contains(event.relatedTarget)) {
        resetTarget();
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible) {
        startAnimation();
      } else {
        stopAnimation();
        target.x = 0;
        target.y = 0;
        current.x = 0;
        current.y = 0;
        parallaxLayer.style.transform =
          "translate3d(0px, 0px, 0) rotateX(0deg) rotateY(0deg) scale(1.14)";
        hero.style.setProperty("--px", "0px");
        hero.style.setProperty("--py", "0px");
      }
    });

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerout", handlePointerOut);
    window.addEventListener("pointerup", resetTarget);
    window.addEventListener("pointercancel", resetTarget);
    observer.observe(hero);

    return () => {
      stopAnimation();
      observer.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerout", handlePointerOut);
      window.removeEventListener("pointerup", resetTarget);
      window.removeEventListener("pointercancel", resetTarget);
      hero.style.removeProperty("--px");
      hero.style.removeProperty("--py");
    };
  }, []);
  return (
    <div ref={heroRef} className="home-page relative isolate">
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div
          ref={parallaxLayerRef}
          className="absolute -inset-[5%] transform-gpu"
          style={{
            perspective: "1200px",
            transform:
              "translate3d(0px, 0px, 0) rotateX(0deg) rotateY(0deg) scale(1.14)",
            transformStyle: "preserve-3d",
          }}
        >
          <video
            className="absolute inset-0 h-full w-full object-cover"
            src={`${import.meta.env.BASE_URL}videos/hero.mp4`}
            poster={`${import.meta.env.BASE_URL}videos/hero-poster.webp`}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
          />
          <div className="absolute inset-0 bg-[rgba(48,29,18,0.24)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(48,29,18,0.12)_100%)]" />
        </div>
      </div>

      <div className="home-page-content relative z-10 space-y-24 py-6 md:py-10">
      <HeroSection />

      <FeaturesSection />

      <HowItWorksSection />

      <ProductDemoSection />

      <JourneySection />

      <ReviewsSection featuredReviews={featuredReviews} />

      <FinalCtaSection />
      </div>
    </div>
  );
}

