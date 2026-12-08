"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  Film,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStreamStore } from "@/store/useStreamStore";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import type { UserProfile } from "@/types";

interface AdminSidebarProps {
  adminUser: UserProfile;
}

const ADMIN_NAV = [
  {
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Content",
    href: "/admin/content",
    icon: Film,
    exact: false,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
    exact: false,
  },
  {
    label: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
    exact: false,
  },
];

export function AdminSidebar({ adminUser }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const logout = useStreamStore((s) => s.logout);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast({
        title: "Signed out",
        description: "You have left the admin dashboard.",
      });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const initials = adminUser.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#141414] border-r border-white/10">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 group"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#e50914] text-white font-black text-lg shadow-lg shadow-[#e50914]/30 transition-transform group-hover:scale-105">
            S
          </div>
          <div className="flex items-center gap-2">
            <span className="text-base font-extrabold tracking-tight text-white">
              STREAM<span className="text-[#e50914]">FLIX</span>
            </span>
            <span className="rounded bg-[#e50914]/20 border border-[#e50914]/40 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ff4d56]">
              Admin
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close admin menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Management
        </div>
        <nav className="space-y-1" aria-label="Admin navigation">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-[#e50914]/15 text-white border border-[#e50914]/30 shadow-sm"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white border border-transparent"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-[#e50914]" : "text-zinc-400"
                  )}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Separator className="my-5 bg-white/10" />

        <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Platform
        </div>
        <Link
          href="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-400 hover:bg-white/5 hover:text-white transition-colors"
        >
          <span className="flex items-center gap-3">
            <ExternalLink className="h-4 w-4 text-zinc-400" />
            View Storefront
          </span>
        </Link>
      </ScrollArea>

      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-3 rounded-lg bg-[#0a0a0c] p-2.5 border border-white/10">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
            style={{ backgroundColor: adminUser.avatarColor || "#e50914" }}
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white flex items-center gap-1">
              {adminUser.name}
              <Shield className="h-3 w-3 text-[#e50914] shrink-0" />
            </p>
            <p className="truncate text-[11px] text-zinc-400">
              {adminUser.email}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={loggingOut}
          onClick={handleLogout}
          className="w-full justify-start border-white/10 bg-white/5 text-zinc-300 hover:bg-red-500/15 hover:text-red-300 hover:border-red-500/30"
        >
          <LogOut className="mr-2 h-4 w-4" />
          {loggingOut ? "Signing out..." : "Logout"}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {sidebarBody}
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#141414]/95 px-4 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            className="text-zinc-200 hover:bg-white/10"
            aria-label="Open admin menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-[#e50914] text-sm font-black text-white">
              S
            </span>
            <span className="text-sm font-extrabold tracking-tight text-white">
              STREAM<span className="text-[#e50914]">FLIX</span>{" "}
              <span className="text-xs font-semibold text-zinc-400">Admin</span>
            </span>
          </Link>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-xs text-zinc-400 hover:text-red-300 hover:bg-red-500/10"
        >
          <LogOut className="mr-1.5 h-3.5 w-3.5" />
          Logout
        </Button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
