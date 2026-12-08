"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Shield, Sparkles } from "lucide-react";
import { useStreamStore } from "@/store/useStreamStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const login = useStreamStore((s) => s.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const getRedirectTarget = (signedInEmail: string) => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const next = params.get("redirect");
      if (next && next.startsWith("/") && !next.startsWith("//")) {
        return next;
      }
    }
    return signedInEmail.trim().toLowerCase() === "admin@streamflix.io"
      ? "/admin"
      : "/";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || "Sign in failed.");
      return;
    }

    toast({
      title: "Welcome back!",
      description: "Your watchlist and progress have been loaded.",
    });
    router.push(getRedirectTarget(email));
    router.refresh();
  };

  const handleDemoFill = async () => {
    setEmail("demo@streamflix.io");
    setPassword("demo1234");
    setError("");
    setSubmitting(true);
    const res = await login("demo@streamflix.io", "demo1234");
    setSubmitting(false);
    if (res.ok) {
      toast({
        title: "Signed in as Alex Rivera",
        description: "Demo account active.",
      });
      router.push("/");
      router.refresh();
    } else {
      setError(res.error || "Demo login failed.");
    }
  };

  const handleAdminFill = async () => {
    setEmail("admin@streamflix.io");
    setPassword("admin1234");
    setError("");
    setSubmitting(true);
    const res = await login("admin@streamflix.io", "admin1234");
    setSubmitting(false);
    if (res.ok) {
      toast({
        title: "Signed in as StreamFlix Admin",
        description: "Opening admin dashboard.",
      });
      router.push("/admin");
      router.refresh();
    } else {
      setError(res.error || "Admin login failed.");
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[#0a0a0c]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(229,9,20,0.18),_transparent_55%)] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <span className="text-lg font-extrabold tracking-tight text-white">
            STREAM<span className="text-[#e50914]">FLIX</span>
          </span>
        </div>

        <Card className="bg-[#141414]/95 border-white/10 shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-white">
              Sign In
            </CardTitle>
            <p className="text-sm text-zinc-400">
              Access your personal watchlist and resume watching anywhere.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-md bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-xs font-medium text-zinc-300"
                >
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="bg-[#1c1c20] border-white/10 text-white"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-zinc-300"
                >
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-[#1c1c20] border-white/10 text-white"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-11 bg-[#e50914] hover:bg-[#f6121d] text-white font-bold"
              >
                {submitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Sign In
              </Button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase">
                <span className="bg-[#141414] px-2 text-zinc-500">or</span>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              disabled={submitting}
              onClick={handleDemoFill}
              className="w-full bg-white/10 hover:bg-white/15 text-white border border-white/10"
            >
              <Sparkles className="mr-2 h-4 w-4 text-[#e50914]" />
              Sign In with Demo Account (demo@streamflix.io)
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleAdminFill}
              className="w-full bg-transparent hover:bg-[#e50914]/15 text-zinc-200 hover:text-white border border-white/10"
            >
              <Shield className="mr-2 h-4 w-4 text-[#e50914]" />
              Sign In as Admin (admin@streamflix.io)
            </Button>

            <p className="pt-2 text-center text-xs text-zinc-400">
              New to StreamFlix?{" "}
              <Link
                href="/register"
                className="font-semibold text-white hover:text-[#e50914] transition-colors"
              >
                Create an account
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
