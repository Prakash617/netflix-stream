"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useStreamStore } from "@/store/useStreamStore";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { ContentDetailDialog } from "@/components/content/ContentDetailDialog";
import { Toaster } from "@/components/ui/toaster";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrateSession = useStreamStore((s) => s.hydrateSession);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const isPlayerRoute = pathname.startsWith("/watch/");
  const isAuthRoute = pathname === "/login" || pathname === "/register";
  const isAdminRoute = pathname.startsWith("/admin");

  if (isPlayerRoute) {
    return (
      <div className="min-h-screen bg-black text-white">
        {children}
        <Toaster />
      </div>
    );
  }

  if (isAuthRoute || isAdminRoute) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] text-white">
        {children}
        <Toaster />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white">
      <Sidebar />
      <div className="flex min-h-screen flex-col lg:pl-60">
        <TopBar />
        <main className="flex-1 pb-16">{children}</main>
        <footer className="border-t border-white/5 px-6 py-8 text-xs text-zinc-500">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="font-semibold text-zinc-400">
              STREAM<span className="text-[#e50914]">FLIX</span> — Streaming Demo Platform
            </p>
            <p>
              Built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui & Zustand.
            </p>
          </div>
        </footer>
      </div>
      <ContentDetailDialog />
      <Toaster />
    </div>
  );
}
