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
  Sparkles,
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

  // Public customer-facing voice route renders standalone without manager sidebar/nav
  if (pathname === "/call") {
    return (
      <div className="min-h-screen bg-[#101820] text-[#F0F5F5]">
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
        <div className="flex items-center gap-3 border-b border-[#283745] px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#24C6A5]/15 border border-[#24C6A5]/30 text-[#24C6A5]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold tracking-tight text-[#F0F5F5]">
                ARIA
              </span>
              <span className="rounded bg-[#202D38] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#24C6A5] border border-[#283745]">
                Voice AI
              </span>
            </div>
            <p className="text-xs text-[#A6B5BC]">Aura Skincare Support</p>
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
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#24C6A5]/12 text-[#24C6A5] border border-[#24C6A5]/25"
                    : "text-[#A6B5BC] hover:bg-[#202D38] hover:text-[#F0F5F5] border border-transparent"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#283745] p-4">
        <div className="rounded-lg bg-[#101820] border border-[#283745] p-3">
          <p className="text-xs font-medium text-[#F0F5F5]">
            Aura Skincare Concierge
          </p>
          <p className="mt-0.5 text-[11px] text-[#A6B5BC]">
            EN / HI / Hinglish • Policy-enforced
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#101820] text-[#F0F5F5]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#283745] bg-[#17232E] lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Header + Drawer */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-[#283745] bg-[#17232E] px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#24C6A5]/15 border border-[#24C6A5]/30 text-[#24C6A5]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-semibold text-[#F0F5F5]">ARIA</span>
              <span className="ml-2 text-xs text-[#A6B5BC]">Aura Skincare</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            className="rounded-lg p-2 text-[#A6B5BC] hover:bg-[#202D38] hover:text-[#F0F5F5]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/60"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-64 bg-[#17232E] border-r border-[#283745]">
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
