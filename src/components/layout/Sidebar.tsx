"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Compass,
  Flame,
  Home,
  Search,
  Tv,
  X,
} from "lucide-react";
import { GENRES } from "@/data/seed";
import { cn } from "@/lib/utils";
import { useStreamStore } from "@/store/useStreamStore";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

const PRIMARY_NAV = [
  { label: "Home", href: "/", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "My List", href: "/my-list", icon: Bookmark },
  { label: "Top 10", href: "/top-10", icon: Flame },
  { label: "Browse by Genre", href: "/browse", icon: Compass },
];

export function Sidebar() {
  const pathname = usePathname();
  const watchlistCount = useStreamStore((s) => s.watchlist.length);
  const mobileMenuOpen = useStreamStore((s) => s.mobileMenuOpen);
  const setMobileMenuOpen = useStreamStore((s) => s.setMobileMenuOpen);

  const navContent = (
    <div className="flex h-full flex-col bg-[#0a0a0c] border-r border-white/10">
      <div className="flex h-16 items-center justify-between px-5">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 group"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#e50914] text-white font-black text-lg shadow-lg shadow-[#e50914]/30 transition-transform group-hover:scale-105">
            S
          </div>
          <span className="text-lg font-extrabold tracking-tight text-white">
            STREAM<span className="text-[#e50914]">FLIX</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <ScrollArea className="flex-1 px-3 py-3">
        <nav className="space-y-1" aria-label="Main navigation">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-[#e50914]/15 text-white border border-[#e50914]/30"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      isActive ? "text-[#e50914]" : "text-zinc-400"
                    )}
                  />
                  {item.label}
                </span>
                {item.href === "/my-list" && watchlistCount > 0 && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-zinc-200">
                    {watchlistCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <Separator className="my-5 bg-white/10" />

        <div className="px-3">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Tv className="h-3.5 w-3.5" />
            Genres
          </div>
          <div className="space-y-0.5">
            {GENRES.map((genre) => {
              const genrePath = `/browse?genre=${encodeURIComponent(genre)}`;
              return (
                <Link
                  key={genre}
                  href={genrePath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-md px-2.5 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-white"
                >
                  {genre}
                </Link>
              );
            })}
          </div>
        </div>
      </ScrollArea>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg bg-[#141414] p-3 border border-white/5">
          <p className="text-xs font-semibold text-white">Ultra HD 4K Ready</p>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            Spatial audio & adaptive streaming enabled.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 lg:block">
        {navContent}
      </aside>

      {/* Mobile Drawer Backdrop & Panel */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
