import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { ComponentType } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

export type ModuleCard = {
  name: string;
  path: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  color: string;
  colorSoft: string;
  colorDark: string;
};

type CarouselStackProps = {
  items: ModuleCard[];
  activePath: string;
  onSelect: (path: string) => void;
  collapsed?: boolean;
};

export default function CarouselStack({ items, activePath, onSelect, collapsed = false }: CarouselStackProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const activeIndex = items.findIndex((item) => item.path === activePath);
  const activeItem = items[activeIndex] ?? items[0];

  const cardWidth = collapsed ? 140 : 260;

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  const scrollBy = useCallback((by: number) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: by, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    updateScrollState();
    return () => el.removeEventListener("scroll", updateScrollState);
  }, [updateScrollState]);

  return (
    <div className="w-full" role="region" aria-roledescription="carousel" aria-label="Studify modules">
      <div
        ref={scrollRef}
        data-carousel-stack="true"
        style={{ touchAction: "pan-x" }}
        className={`relative isolate flex overflow-x-auto overflow-y-hidden scroll-snap-x snap-mandatory scrollbar-hide ${collapsed ? "h-[200px] px-2" : "h-[300px] sm:h-[320px] lg:h-[340px] px-4"}`}
      >
        <div className={`flex gap-3 min-w-0 ${collapsed ? "px-1" : "px-2"}`} data-scroll-container="true">
          {items.map((item, index) => {
            const style: React.CSSProperties & Record<string, string | number> = {
              "--module-color": item.color,
              "--module-color-soft": item.colorSoft,
              "--module-color-dark": item.colorDark,
              width: cardWidth,
              minWidth: cardWidth,
            };
            const isActive = activeIndex === index;
            const activeClasses = "z-20 transform scale-105 border-2 border-[var(--module-color)] shadow-lg shadow-[var(--module-color)]/20";
            const inactiveClasses = "z-0 transform scale-95 opacity-90 border-[var(--color-border)] shadow-md shadow-[0_0_20px_rgba(0,0,0,0.08)]";
            const paddingClasses = collapsed ? "p-1 sm:p-1.5" : "p-4 sm:p-5 lg:p-6";
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => onSelect(item.path)}
                aria-current={isActive ? "page" : undefined}
                data-module-index={index}
                className={`module-art-card shrink-0 flex flex-col justify-between overflow-hidden rounded-[24px] border transition-all duration-300 outline-none focus-visible:ring-0 snap-center ${isActive ? activeClasses : inactiveClasses} ${paddingClasses}`}
                style={style}
              >
                <div
                  className="module-art-card__background absolute inset-0 transition-transform duration-700"
                  aria-hidden="true"
                  style={{
                    background: `linear-gradient(145deg, var(--module-color-soft) 0%, var(--module-color) 49%, var(--module-color-dark) 100%)`,
                  }}
                />
                <div className="module-art-card__shade absolute inset-0" aria-hidden="true" />
                <div className="module-art-scene absolute inset-x-0 top-1/4 flex justify-center" aria-hidden="true">
                  <div className="module-art-object">
                    <span className="module-art-object__core" />
                    <span className="module-art-object__detail" />
                    <span className="module-art-object__accent" />
                  </div>
                </div>
                <div className="relative flex items-start justify-between">
                  <span className={`flex items-center justify-center rounded-2xl bg-[var(--module-color-soft)] text-[var(--module-color)] backdrop-blur-sm ${collapsed ? "h-8 w-8" : "h-11 w-11"}`}>
                    <item.icon size={collapsed ? 15 : 20} strokeWidth={1.8} />
                  </span>
                  {!collapsed && (
                    <span className="rounded-full bg-[var(--color-surface)] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--color-text)] sm:text-[10px]">
                      0{index + 1}
                    </span>
                  )}
                </div>
                {!collapsed && (
                  <div className="relative mt-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--color-text-muted)]">Studify module</p>
                    <p className="mt-1 text-xl font-bold leading-tight sm:text-2xl text-[var(--color-text)]">{item.name}</p>
                    <div className="mt-4 h-1 w-12 rounded-full bg-[var(--color-border)]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className={`mx-auto mt-3 flex max-w-sm items-center justify-between ${collapsed ? "gap-1" : "gap-4"}`}>
        <button
          type="button"
          onClick={() => scrollBy(-260)}
          disabled={!canScrollLeft}
          aria-label="Previous module"
          className={`flex shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] shadow-sm transition outline-none focus-visible:ring-0 ${!canScrollLeft ? "opacity-50 cursor-not-allowed" : "hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"} ${collapsed ? "h-8 w-8" : "h-10 w-10"}`}
        >
          <ChevronLeft size={18} />
        </button>
        <p className={`min-w-0 flex-1 text-center font-medium text-[var(--color-text-muted)] ${collapsed ? "text-[10px]" : "text-xs"}`} aria-live="polite">
          {collapsed ? `${activeIndex + 1}/${items.length}` : (
            <>
              {activeItem.name} <span className="mx-1 text-[var(--color-border)]">·</span> {activeIndex + 1} of {items.length}
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => scrollBy(260)}
          disabled={!canScrollRight}
          aria-label="Next module"
          className={`flex shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] shadow-sm transition outline-none focus-visible:ring-0 ${!canScrollRight ? "opacity-50 cursor-not-allowed" : "hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"} ${collapsed ? "h-8 w-8" : "h-10 w-10"}`}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
