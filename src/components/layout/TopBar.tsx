"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  Clock,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useStreamStore } from "@/store/useStreamStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

export function TopBar() {
  const router = useRouter();
  const { toast } = useToast();
  const [scrolled, setScrolled] = useState(false);
  const [query, setQuery] = useState("");

  const user = useStreamStore((s) => s.user);
  const logout = useStreamStore((s) => s.logout);
  const login = useStreamStore((s) => s.login);
  const setMobileMenuOpen = useStreamStore((s) => s.setMobileMenuOpen);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  const handleDemoLogin = async () => {
    const res = await login("demo@streamflix.io", "demo1234");
    if (res.ok) {
      toast({
        title: "Signed in as Alex Rivera",
        description: "Your watchlist and watch progress are synced.",
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    toast({
      title: "Signed out",
      description: "You are now browsing in guest mode.",
    });
  };

  const initials = user
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "G";

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 transition-colors duration-300",
        scrolled
          ? "bg-[#0a0a0c]/95 backdrop-blur-md border-b border-white/10"
          : "bg-gradient-to-b from-[#0a0a0c]/90 via-[#0a0a0c]/40 to-transparent"
      )}
    >
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden text-zinc-200 hover:bg-white/10"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Link
          href="/"
          className="flex items-center gap-1.5 font-extrabold tracking-tight text-white lg:hidden"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded bg-[#e50914] text-sm font-black">
            S
          </span>
          <span className="hidden sm:inline text-base">
            STREAM<span className="text-[#e50914]">FLIX</span>
          </span>
        </Link>

        <form
          onSubmit={handleSearchSubmit}
          className="relative hidden sm:flex items-center flex-1 max-w-md"
        >
          <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Titles, genres, cast, directors..."
            className="h-9 pl-9 pr-4 bg-[#141414]/90 border-white/10 text-sm text-white placeholder:text-zinc-500 focus-visible:ring-[#e50914]"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Button
          variant="ghost"
          size="icon"
          asChild
          className="sm:hidden text-zinc-200 hover:bg-white/10"
        >
          <Link href="/search" aria-label="Search">
            <Search className="h-5 w-5" />
          </Link>
        </Button>

        {!user && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleDemoLogin}
            className="hidden md:inline-flex border-white/15 bg-white/5 text-xs text-zinc-200 hover:bg-white/10 hover:text-white"
          >
            <Sparkles className="mr-1.5 h-3.5 w-3.5 text-[#e50914]" />
            Demo Sign In
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-full bg-[#141414] p-1 pr-2.5 border border-white/10 hover:border-white/25 transition-colors focus:outline-none focus:ring-2 focus:ring-[#e50914]"
              aria-label="User profile menu"
            >
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: user?.avatarColor || "#27272a" }}
              >
                {initials}
              </div>
              <span className="hidden sm:inline max-w-[110px] truncate text-xs font-medium text-zinc-200">
                {user ? user.name : "Guest"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-60 bg-[#141414] border-white/10 text-zinc-100"
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-semibold text-white">
                  {user ? user.name : "Guest Viewer"}
                </p>
                <p className="text-xs text-zinc-400 truncate">
                  {user ? user.email : "Sign in to sync across devices"}
                </p>
                {user && (
                  <span className="mt-1 inline-flex w-fit items-center rounded bg-[#e50914]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#ff4d56]">
                    {user.plan}
                  </span>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/10" />
            <DropdownMenuItem asChild className="focus:bg-white/10 cursor-pointer">
              <Link href="/my-list">
                <Bookmark className="mr-2 h-4 w-4 text-zinc-400" />
                My List
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="focus:bg-white/10 cursor-pointer">
              <Link href="/top-10">
                <Clock className="mr-2 h-4 w-4 text-zinc-400" />
                Top 10 Charts
              </Link>
            </DropdownMenuItem>
            {user?.email.toLowerCase() === "admin@streamflix.io" && (
              <DropdownMenuItem asChild className="focus:bg-white/10 cursor-pointer">
                <Link href="/admin">
                  <Shield className="mr-2 h-4 w-4 text-[#e50914]" />
                  Admin Dashboard
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator className="bg-white/10" />
            {user ? (
              <DropdownMenuItem
                onClick={handleLogout}
                className="text-red-400 focus:bg-red-500/15 focus:text-red-300 cursor-pointer"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem
                  onClick={handleDemoLogin}
                  className="focus:bg-white/10 cursor-pointer"
                >
                  <User className="mr-2 h-4 w-4 text-[#e50914]" />
                  Quick Demo Login
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="focus:bg-white/10 cursor-pointer">
                  <Link href="/login">
                    <LogIn className="mr-2 h-4 w-4 text-zinc-400" />
                    Sign In
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="focus:bg-white/10 cursor-pointer">
                  <Link href="/register">
                    <UserPlus className="mr-2 h-4 w-4 text-zinc-400" />
                    Create Account
                  </Link>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
