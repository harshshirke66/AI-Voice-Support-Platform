import type { Metadata } from "next";
import React, { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ARIA — Aura Skincare AI Voice Support Platform",
  description:
    "Enterprise AI voice customer support platform for Aura Skincare with real-time multilingual voice, policy enforcement, and manager analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#101820] text-[#F0F5F5]">
        <Suspense fallback={null}>
          <AppShell>{children}</AppShell>
        </Suspense>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#17232E",
              border: "1px solid #283745",
              color: "#F0F5F5",
            },
          }}
        />
      </body>
    </html>
  );
}
