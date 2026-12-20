import type { Metadata } from "next";
import "./globals.css";
import { PlatformProvider } from "@/context/PlatformContext";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "SENTRIX AI — Agentic Cyber Intelligence Platform",
  description:
    "Explainable cyber patrolling, digital indicator investigation, and incident correlation platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <PlatformProvider>
          <AppShell>{children}</AppShell>
        </PlatformProvider>
      </body>
    </html>
  );
}
