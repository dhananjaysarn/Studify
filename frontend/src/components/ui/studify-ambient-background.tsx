import { useEffect, useMemo, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";

export type AmbientIntensity =
  | "home"
  | "welcome"
  | "subtle"
  | "verySubtle"
  | "dashboard"
  | "discover"
  | "career";

type StudifyAmbientBackgroundProps = {
  intensity?: AmbientIntensity;
  animationEnabled?: boolean;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  opacity: number;
  wander: number;
};

type Palette = {
  particle: [number, number, number];
  line: [number, number, number];
};

const INTENSITY_BY_PATH: Array<[RegExp, AmbientIntensity]> = [
  [/^\/$/, "home"],
  [/^\/login\/?$/, "welcome"],
  [/^\/register\/?$/, "welcome"],
  [/^\/dashboard/, "dashboard"],
  [/^\/learn\/ai/, "subtle"],
  [/^\/ai-mentor/, "subtle"],
  [/^\/learn/, "verySubtle"],
  [/^\/grow/, "subtle"],
  [/^\/discover/, "discover"],
  [/^\/career/, "career"],
  [/^\/profile/, "subtle"],
  [/^\/about/, "verySubtle"],
  [/^\/reviews/, "verySubtle"],
  [/^\/contact/, "verySubtle"],
];

function intensityFromPath(pathname: string): AmbientIntensity {
  for (const [pattern, intensity] of INTENSITY_BY_PATH) {
    if (pattern.test(pathname)) return intensity;
  }
  return "verySubtle";
}

function parseRgb(value: string): [number, number, number] {
  const trimmed = value.trim();
  const hex = trimmed.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = hex[1];
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
  }
  const rgb = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return [99, 102, 241];
}

function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const primary = parseRgb(styles.getPropertyValue("--color-primary") || "#6366f1");
  const text = parseRgb(styles.getPropertyValue("--color-text") || "#172033");
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  return {
    particle: primary,
    line: isDark ? primary : text,
  };
}

function deviceProfile() {
  const width = window.innerWidth;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
    hardwareConcurrency?: number;
  };
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet = nav.connection?.effectiveType === "2g" || nav.connection?.effectiveType === "slow-2g";
  const lowMemory = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const lowCpu = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4;
  const lowPower = saveData || slowNet || lowMemory || lowCpu;

  if (width < 768) return { kind: "mobile" as const, lowPower: true };
  if (width < 1024) return { kind: "tablet" as const, lowPower };
  return { kind: "desktop" as const, lowPower };
}

function particleBudget(intensity: AmbientIntensity, profile: ReturnType<typeof deviceProfile>, reduced: boolean) {
  if (reduced) return 0;

  const base = {
    home: { desktop: 30, tablet: 18, mobile: 8 },
    welcome: { desktop: 24, tablet: 16, mobile: 7 },
    subtle: { desktop: 20, tablet: 14, mobile: 6 },
    verySubtle: { desktop: 16, tablet: 12, mobile: 5 },
    dashboard: { desktop: 12, tablet: 8, mobile: 4 },
    discover: { desktop: 32, tablet: 18, mobile: 9 },
    career: { desktop: 18, tablet: 13, mobile: 6 },
  }[intensity][profile.kind];

  return profile.lowPower ? Math.max(4, Math.round(base * 0.65)) : base;
}

function alphaScale(intensity: AmbientIntensity, dark: boolean) {
  const table = {
    home: dark ? 1 : 0.85,
    welcome: dark ? 0.9 : 0.75,
    subtle: dark ? 0.7 : 0.55,
    verySubtle: dark ? 0.55 : 0.42,
    dashboard: dark ? 0.38 : 0.28,
    discover: dark ? 1 : 0.9,
    career: dark ? 0.65 : 0.5,
  };
  return table[intensity];
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function StudifyAmbientBackground({
  intensity: intensityProp,
  animationEnabled = true,
}: StudifyAmbientBackgroundProps) {
  const location = useLocation();
  const { theme, settings } = useAppContext();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const routeIntensity = useMemo(
    () => intensityProp ?? intensityFromPath(location.pathname),
    [intensityProp, location.pathname],
  );

  const reduced =
    settings.reducedMotion ||
    (typeof window !== "undefined" && prefersReducedMotion()) ||
    !animationEnabled;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let frame = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let palette = readPalette();
    let running = true;
    let last = performance.now();
    let slowFrames = 0;
    let simplified = false;

    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const alpha = alphaScale(routeIntensity, dark);

    const resize = () => {
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const seed = () => {
      const profile = deviceProfile();
      const count = simplified
        ? Math.max(4, Math.round(particleBudget(routeIntensity, profile, reduced) * 0.5))
        : particleBudget(routeIntensity, profile, reduced);
      particles = Array.from({ length: count }, () => {
        const speed = 0.045 + Math.random() * 0.08;
        const angle = Math.random() * Math.PI * 2;
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 0.7 + Math.random() * 1.4,
          opacity: (dark ? 0.1 : 0.07) + Math.random() * 0.08,
          wander: Math.random() * Math.PI * 2,
        };
      });
    };

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    try {
      resize();
      seed();
    } catch {
      return;
    }

    const onVisibility = () => {
      running = document.visibilityState === "visible";
      if (running) last = performance.now();
    };

    const onResize = () => {
      resize();
      for (const p of particles) {
        p.x = Math.min(width, Math.max(0, p.x));
        p.y = Math.min(height, Math.max(0, p.y));
      }
    };

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => {
      if (media.matches || settings.reducedMotion) particles = [];
    };

    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    media.addEventListener("change", onMotion);

    const linkDistance = routeIntensity === "discover" ? 140 : routeIntensity === "home" ? 128 : 110;
    const maxLinks = routeIntensity === "dashboard" || deviceProfile().kind === "mobile" ? 1 : 2;
    const speedCap = routeIntensity === "discover" ? 0.16 : 0.12;

    const tick = (now: number) => {
      if (disposed) return;
      frame = requestAnimationFrame(tick);
      if (!running || reduced || particles.length === 0) {
        ctx.clearRect(0, 0, width, height);
        return;
      }

      const dt = Math.min(32, now - last);
      last = now;
      if (dt > 28) {
        slowFrames += 1;
        if (slowFrames > 45 && !simplified) {
          simplified = true;
          seed();
        }
      } else {
        slowFrames = Math.max(0, slowFrames - 1);
      }

      const step = dt / 16.67;
      ctx.clearRect(0, 0, width, height);

      const [pr, pg, pb] = palette.particle;
      const [lr, lg, lb] = palette.line;

      for (const p of particles) {
        p.wander += 0.002 * step;
        p.vx += Math.cos(p.wander) * 0.0012 * step;
        p.vy += Math.sin(p.wander * 0.85) * 0.0012 * step;
        const mag = Math.hypot(p.vx, p.vy) || 0.001;
        if (mag > speedCap) {
          p.vx = (p.vx / mag) * speedCap;
          p.vy = (p.vy / mag) * speedCap;
        }
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.x < -8) p.x = width + 8;
        if (p.x > width + 8) p.x = -8;
        if (p.y < -8) p.y = height + 8;
        if (p.y > height + 8) p.y = -8;
      }

      if (!simplified && deviceProfile().kind !== "mobile") {
        ctx.lineWidth = 0.7;
        for (let i = 0; i < particles.length; i += 1) {
          let links = 0;
          for (let j = i + 1; j < particles.length && links < maxLinks; j += 1) {
            const a = particles[i];
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist = Math.hypot(dx, dy);
            if (dist > linkDistance) continue;
            const fade = (1 - dist / linkDistance) * 0.09 * alpha;
            ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${fade})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            links += 1;
          }
        }
      }

      for (const p of particles) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${pr}, ${pg}, ${pb}, ${p.opacity * alpha})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    palette = readPalette();
    frame = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      media.removeEventListener("change", onMotion);
    };
  }, [routeIntensity, theme, reduced, settings.reducedMotion]);

  return (
    <div
      className="ambient-root pointer-events-none fixed inset-0 z-0 overflow-hidden"
      data-intensity={routeIntensity}
      data-theme={theme}
      data-static={reduced ? "true" : "false"}
      aria-hidden="true"
    >
      <div className="ambient-wash" />
      <div className="ambient-orbs">
        <span className="ambient-orb ambient-orb-a" />
        <span className="ambient-orb ambient-orb-b" />
        <span className="ambient-orb ambient-orb-c" />
      </div>
      <canvas ref={canvasRef} className="ambient-canvas" />
    </div>
  );
}
