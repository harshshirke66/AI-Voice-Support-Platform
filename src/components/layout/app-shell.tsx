"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Mic,
  PhoneCall,
  Package,
  Sliders,
  UserCheck,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/agent", label: "Live Voice Agent", icon: Mic },
  { href: "/calls", label: "Call History", icon: PhoneCall },
  { href: "/orders", label: "Orders", icon: Package },
  { href: "/settings", label: "Voice Controls", icon: Sliders },
  { href: "/handoffs", label: "Human Handoffs", icon: UserCheck },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === "/call") {
    return (
      <div className="min-h-screen bg-[#09090B] text-[#FAFAFA]">
        {children}
      </div>
    );
  }

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-3 border-b border-[#27272A] px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FAFAFA] text-[#09090B] text-sm font-bold tracking-tight">
            A
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-tight text-[#FAFAFA]">
                ARIA
              </span>
              <span className="rounded bg-[#18181C] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#A1A1AA] border border-[#27272A]">
                Voice
              </span>
            </div>
            <p className="text-xs text-[#71717A]">Aura Skincare Support</p>
          </div>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#18181C] text-[#FAFAFA] border border-[#27272A]"
                    : "text-[#A1A1AA] hover:bg-[#18181C]/60 hover:text-[#FAFAFA] border border-transparent"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#27272A] p-4">
        <div className="rounded-lg bg-[#09090B] border border-[#27272A] p-3">
          <p className="text-xs font-medium text-[#FAFAFA]">
            Aura Skincare Concierge
          </p>
          <p className="mt-0.5 text-[11px] text-[#71717A]">
            EN / HI / Hinglish • Policy-enforced
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#09090B] text-[#FAFAFA]">
      <aside className="hidden w-64 shrink-0 border-r border-[#27272A] bg-[#111114] lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-[#27272A] bg-[#111114] px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FAFAFA] text-[#09090B] text-xs font-bold">
              A
            </div>
            <div>
              <span className="text-sm font-semibold text-[#FAFAFA]">ARIA</span>
              <span className="ml-2 text-xs text-[#71717A]">Aura Skincare</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-2 text-[#A1A1AA] hover:bg-[#18181C] hover:text-[#FAFAFA]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-64 bg-[#111114] border-r border-[#27272A]">
              {navContent}
            </aside>
          </div>
        )}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
