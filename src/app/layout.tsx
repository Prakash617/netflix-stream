import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "StreamFlix — Watch Movies & TV Series Online",
  description:
    "Stream original series, blockbuster films, and curated documentaries in Ultra HD 4K.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans bg-[#0a0a0c] text-white`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
