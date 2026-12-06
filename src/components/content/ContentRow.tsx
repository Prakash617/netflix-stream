"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ContentItem, WatchHistoryItem } from "@/types";
import { ContentCard } from "@/components/content/ContentCard";

interface ContentRowProps {
  title: string;
  subtitle?: string;
  items: ContentItem[];
  viewAllHref?: string;
  historyMap?: Record<string, WatchHistoryItem>;
  ranked?: boolean;
  variant?: "landscape" | "poster";
}

export function ContentRow({
  title,
  subtitle,
  items,
  viewAllHref,
  historyMap,
  ranked = false,
  variant = "landscape",
}: ContentRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (!items.length) return null;

  const scrollByAmount = (direction: "left" | "right") => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({
      left: direction === "left" ? -distance : distance,
      behavior: "smooth",
    });
  };

  return (
    <section className="relative space-y-3 py-3">
      <div className="flex items-end justify-between px-4 sm:px-6 lg:px-10">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>
          )}
        </div>
        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
          >
            Explore All →
          </Link>
        )}
      </div>

      <div className="group/row relative">
        {/* Left Scroll Arrow */}
        <button
          type="button"
          onClick={() => scrollByAmount("left")}
          aria-label={`Scroll ${title} left`}
          className="hidden md:flex absolute left-1 top-1/2 -translate-y-1/2 z-30 h-11 w-11 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white opacity-0 group-hover/row:opacity-100 hover:bg-black hover:scale-105 transition-all"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        {/* Horizontal Touch-Friendly Carousel */}
        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-3.5 sm:gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory px-4 sm:px-6 lg:px-10 py-2"
        >
          {items.map((item, idx) => (
            <div key={item.id} className="snap-start">
              <ContentCard
                content={item}
                watchProgress={historyMap?.[item.id]}
                rank={ranked ? item.top10Rank ?? idx + 1 : undefined}
                variant={ranked ? "poster" : variant}
              />
            </div>
          ))}
        </div>

        {/* Right Scroll Arrow */}
        <button
          type="button"
          onClick={() => scrollByAmount("right")}
          aria-label={`Scroll ${title} right`}
          className="hidden md:flex absolute right-1 top-1/2 -translate-y-1/2 z-30 h-11 w-11 items-center justify-center rounded-full bg-black/75 border border-white/15 text-white opacity-0 group-hover/row:opacity-100 hover:bg-black hover:scale-105 transition-all"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
    </section>
  );
}
