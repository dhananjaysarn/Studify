import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentType, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

export type CarouselModule = {
  name: string;
  path: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
};

type CarouselStackedProps = {
  items: CarouselModule[];
  activePath: string;
  onSelect: (path: string) => void;
  collapsed?: boolean;
};

type CarouselConfig = {
  sensitivity: number;
  xMultiplier: number;
  rotationMultiplier: number;
  scaleReduction: number;
  cardWidth: number;
  cardHeight: number;
};

type PointerDrag = {
  pointerId: number;
  startX: number;
  startProgress: number;
  previewIndex: number | null;
  dragging: boolean;
};

function getCarouselConfig(containerWidth: number, viewportWidth: number, collapsed: boolean): CarouselConfig {
  const base = viewportWidth < 640
    ? { sensitivity: 180, xMultiplier: 120, rotationMultiplier: 6, scaleReduction: 0.05, cardWidth: 176, cardHeight: 224 }
    : viewportWidth < 1024
      ? { sensitivity: 220, xMultiplier: 160, rotationMultiplier: 8, scaleReduction: 0.06, cardWidth: 224, cardHeight: 280 }
      : { sensitivity: 250, xMultiplier: 200, rotationMultiplier: 10, scaleReduction: 0.07, cardWidth: 256, cardHeight: 300 };
  const cardWidth = Math.min(base.cardWidth, Math.max(1, containerWidth * 0.72));
  const cardHeight = collapsed
    ? Math.min(base.cardHeight, cardWidth * 1.45)
    : base.cardHeight;

  return {
    sensitivity: base.sensitivity,
    xMultiplier: Math.min(base.xMultiplier, containerWidth * 0.45),
    rotationMultiplier: base.rotationMultiplier,
    scaleReduction: base.scaleReduction,
    cardWidth,
    cardHeight,
  };
}

export default function CarouselStacked({ items, activePath, onSelect, collapsed = false }: CarouselStackedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const progress = useMotionValue(0);
  const [windowWidth, setWindowWidth] = useState(1024);
  const [containerWidth, setContainerWidth] = useState(0);
  const resizeFrame = useRef<number | null>(null);
  const progressAnimation = useRef<ReturnType<typeof animate> | null>(null);
  const targetProgress = useRef(0);
  const pointerDrag = useRef<PointerDrag | null>(null);
  const hoverBase = useRef<number | null>(null);
  const hoverMoved = useRef(false);
  const isDragging = useRef(false);
  const activeIndex = Math.max(0, items.findIndex((item) => item.path === activePath));
  const [selectedIndex, setSelectedIndex] = useState(activeIndex);
  const config = useMemo(
    () => getCarouselConfig(containerWidth || windowWidth, windowWidth, collapsed),
    [collapsed, containerWidth, windowWidth],
  );

  useEffect(() => {
    const updateDimensions = () => {
      setWindowWidth(window.innerWidth);
      if (containerRef.current) setContainerWidth(containerRef.current.clientWidth);
    };
    updateDimensions();
    const handleResize = () => {
      if (resizeFrame.current !== null) window.cancelAnimationFrame(resizeFrame.current);
      resizeFrame.current = window.requestAnimationFrame(() => {
        resizeFrame.current = window.requestAnimationFrame(() => {
          updateDimensions();
          resizeFrame.current = null;
        });
      });
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      if (resizeFrame.current !== null) window.cancelAnimationFrame(resizeFrame.current);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    progressAnimation.current?.stop();
    progress.set(activeIndex);
    targetProgress.current = activeIndex;
    setSelectedIndex(activeIndex);
  }, [activeIndex, progress]);

  useEffect(() => () => progressAnimation.current?.stop(), []);

  function wrapIndex(index: number) {
    return (index % items.length + items.length) % items.length;
  }

  function settleTo(target: number) {
    progressAnimation.current?.stop();
    targetProgress.current = target;
    setSelectedIndex(wrapIndex(target));
    progressAnimation.current = animate(progress, target, {
      type: "spring",
      stiffness: 180,
      damping: 28,
      mass: 1,
    });
  }

  function nudge(by: number) {
    settleTo(Math.round(targetProgress.current) + by);
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    progressAnimation.current?.stop();
    const previewIndex = hoverMoved.current ? Math.round(targetProgress.current) : null;
    hoverBase.current = null;
    hoverMoved.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startProgress: progress.get(),
      previewIndex,
      dragging: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = pointerDrag.current;
    if (!drag) return;
    if (drag.pointerId !== event.pointerId) return;

    const distance = event.clientX - drag.startX;
    if (!drag.dragging && Math.abs(distance) < 6) return;
    drag.dragging = true;
    isDragging.current = true;

    const next = drag.startProgress - distance / config.sensitivity;
    targetProgress.current = next;
    progress.set(next);
    const currentIndex = wrapIndex(Math.round(next));
    if (currentIndex !== selectedIndex) {
      setSelectedIndex(currentIndex);
    }
  }

  function handleTap(clientX: number, previewIndex: number | null) {
    if (previewIndex !== null) {
      onSelect(items[wrapIndex(previewIndex)].path);
      return;
    }
    const bounds = containerRef.current?.getBoundingClientRect();
    if (!bounds || items.length === 0) return;
    const distanceFromCenter = clientX - (bounds.left + bounds.width / 2);
    const cardOffset = Math.abs(distanceFromCenter) < config.cardWidth / 2
      ? 0
      : Math.round(distanceFromCenter / config.xMultiplier);
    onSelect(items[wrapIndex(Math.round(targetProgress.current + cardOffset))].path);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = pointerDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (drag.dragging) {
      settleTo(Math.round(progress.get()));
    } else {
      handleTap(event.clientX, drag.previewIndex);
    }

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerDrag.current = null;
    isDragging.current = false;
    hoverBase.current = event.pointerType === "mouse" ? Math.round(targetProgress.current) : null;
    hoverMoved.current = false;
  }

  function handlePointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = pointerDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.dragging) settleTo(Math.round(progress.get()));
    pointerDrag.current = null;
    isDragging.current = false;
    hoverBase.current = null;
    hoverMoved.current = false;
  }

  function handlePointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.buttons !== 0) return;
    hoverBase.current = Math.round(targetProgress.current);
    hoverMoved.current = false;
  }

  function handlePointerLeave() {
    hoverBase.current = null;
    hoverMoved.current = false;
  }

  const wheelTimeout = useRef<number | null>(null);
  function handleWheel(event: React.WheelEvent) {
    if (isDragging.current) return;
    if (Math.abs(event.deltaX) < Math.abs(event.deltaY)) return;
    event.preventDefault();
    if (wheelTimeout.current) return;
    const dir = event.deltaX > 0 ? 1 : -1;
    nudge(dir);
    wheelTimeout.current = window.setTimeout(() => {
      wheelTimeout.current = null;
    }, 140);
  }

  return (
    <div className="w-full" role="region" aria-roledescription="carousel" aria-label="Studify modules">
      <div
        ref={containerRef}
        data-carousel-stack="true"
        style={{ touchAction: "none" }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            nudge(-1);
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            nudge(1);
          }
        }}
        className={`relative isolate flex w-full select-none items-center justify-center overflow-hidden overscroll-contain ${collapsed ? "h-[290px]" : "h-[270px] sm:h-[340px] lg:h-[360px]"}`}>
        {items.map((item, index) => (
          <CarouselCard
            key={item.path}
            item={item}
            index={index}
            total={items.length}
            progress={progress}
            config={config}
            active={index === selectedIndex}
            collapsed={collapsed}
            cardWidth={config.cardWidth}
            cardHeight={config.cardHeight}
            onSelect={() => onSelect(item.path)}
          />
        ))}
        <div
          onPointerEnter={handlePointerEnter}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
          onWheel={handleWheel}
          style={{ touchAction: "none" }}
          className={`absolute inset-0 z-[200] ${isDragging.current ? "cursor-grabbing" : "cursor-grab"}`}
          aria-hidden="true"
        />
      </div>
      <div className={`mx-auto mt-3 flex max-w-sm items-center justify-between ${collapsed ? "gap-1" : "gap-4"}`}>
        <button
          type="button"
          onClick={() => nudge(-1)}
          className={`flex shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] shadow-sm transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${collapsed ? "h-8 w-8" : "h-10 w-10"}`}
          aria-label="Previous module"
        >
          <ChevronLeft size={18} />
        </button>
        <p className={`min-w-0 flex-1 text-center font-medium text-[var(--color-text-muted)] ${collapsed ? "text-[10px]" : "text-xs"}`} aria-live="polite">
          {collapsed ? `${selectedIndex + 1}/${items.length}` : <>{items[selectedIndex]?.name} <span className="mx-1 text-[var(--color-border)]">·</span> {selectedIndex + 1} of {items.length}</>}
        </p>
        <button
          type="button"
          onClick={() => nudge(1)}
          className={`flex shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] shadow-sm transition hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${collapsed ? "h-8 w-8" : "h-10 w-10"}`}
          aria-label="Next module"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

type CarouselCardProps = {
  item: CarouselModule;
  index: number;
  total: number;
  progress: MotionValue<number>;
  config: CarouselConfig;
  active: boolean;
  collapsed: boolean;
  cardWidth: number;
  cardHeight: number;
  onSelect: () => void;
};

function CarouselCard({ item, index, total, progress, config, active, collapsed, cardWidth, cardHeight, onSelect }: CarouselCardProps) {
  const offset = useTransform(progress, (value) => {
    let difference = (index - value) % total;
    if (difference > total / 2) difference -= total;
    if (difference < -total / 2) difference += total;
    return difference;
  });
  const x = useTransform(offset, (value) => value * config.xMultiplier);
  const rotate = useTransform(offset, (value) => {
    if (Math.abs(value) < 0.05) return 0;
    return value * config.rotationMultiplier;
  });
  const scale = useTransform(offset, (value) => 1 - Math.abs(value) * config.scaleReduction);
  const opacity = useTransform(
    offset,
    [-total / 2, -total / 2 + 0.5, 0, total / 2 - 0.5, total / 2],
    [0, 1, 1, 1, 0],
  );
  const zIndex = useTransform(offset, (value) => Math.round(100 - Math.abs(value) * 10));
  const pointerEvents = useTransform(offset, (value) => (Math.abs(value) <= 2.2 ? "auto" : "none"));
  const contentOpacity = useTransform(offset, [-0.5, 0, 0.5], [0, 1, 0]);
  const shadeOpacity = useTransform(offset, [-2, -0.5, 0, 0.5, 2], [0.5, 0.2, 0, 0.2, 0.5]);
  const Icon = item.icon;

  return (
    <motion.button
      type="button"
      onClick={onSelect}
      style={{ x, rotate, scale, opacity, zIndex, pointerEvents, width: cardWidth, height: cardHeight }}
      aria-current={active ? "page" : undefined}
      data-module-index={index}
      className={`module-art-card group absolute flex flex-col justify-between overflow-hidden rounded-[24px] border text-left text-[var(--color-text)] transition-shadow ${collapsed ? "p-1.5 sm:p-2" : "p-4 sm:p-5 lg:p-6"} ${active ? "cursor-pointer border-[var(--color-primary)] shadow-2xl shadow-[var(--color-primary)]/20" : "cursor-pointer border-[var(--color-border)] shadow-xl shadow-[0_0_20px_rgba(0,0,0,0.1)]"}`}
    >
      <div className="module-art-card__background absolute inset-0 transition-transform duration-700 group-hover:scale-105" aria-hidden="true" />
      <div className="module-art-card__shade absolute inset-0" aria-hidden="true" />
      <motion.div style={{ opacity: shadeOpacity }} className="pointer-events-none absolute inset-0 bg-black/40" aria-hidden="true" />
      <div className="module-art-scene absolute inset-x-0 top-1/4 flex justify-center" aria-hidden="true">
        <div className="module-art-object">
          <span className="module-art-object__core" />
          <span className="module-art-object__detail" />
          <span className="module-art-object__accent" />
        </div>
      </div>
      <div className="relative flex items-start justify-between">
        <span className={`flex items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] backdrop-blur-sm ${collapsed ? "h-8 w-8" : "h-11 w-11"}`}><Icon size={collapsed ? 15 : 20} strokeWidth={1.8} /></span>
        {!collapsed && <span className="rounded-full bg-[var(--color-surface)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--color-text)] sm:text-[10px]">0{index + 1}</span>}
      </div>
      {!collapsed && <motion.div style={{ opacity: contentOpacity }} className="relative">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">Studify module</p>
        <p className="mt-1 text-xl font-bold leading-tight sm:text-2xl text-[var(--color-text)]">{item.name}</p>
        <div className="mt-4 h-1 w-12 rounded-full bg-[var(--color-border)]" />
      </motion.div>}
    </motion.button>
  );
}
