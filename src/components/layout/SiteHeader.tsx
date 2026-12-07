"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { BRAND_CONFIG, HEADER_NAV_LINKS } from "@/config/brand";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { ScraperFeedStatus } from "@/lib/rates/types";

const emptySubscribe = () => () => {};

interface SiteHeaderProps {
  feeds: ScraperFeedStatus[];
  isDataStale: boolean;
  statusTriggerRef: React.RefObject<HTMLButtonElement | null>;
  onOpenStatus: () => void;
}

function getWorstStatusDotColor(
  feeds: ScraperFeedStatus[],
  isDataStale: boolean
): { dotClass: string; statusTitle: string } {
  if (feeds.some((f) => f.status === "failed")) {
    return {
      dotClass: "bg-[var(--down)]",
      statusTitle: "One or more feeds failed",
    };
  }
  if (
    isDataStale ||
    feeds.length === 0 ||
    feeds.some((f) => f.status === "fallback_used" || f.isFallback)
  ) {
    return {
      dotClass: "bg-[var(--warn)]",
      statusTitle: "Fallback active or data delayed",
    };
  }
  return {
    dotClass: "bg-[var(--up)]",
    statusTitle: "All feeds healthy and live",
  };
}

function BrandMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0 text-[var(--accent)]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <line x1="12" y1="2.5" x2="12" y2="21.5" />
      <line x1="2.5" y1="12" x2="21.5" y2="12" />
      <line x1="5.2" y1="5.2" x2="18.8" y2="18.8" />
      <line x1="18.8" y1="5.2" x2="5.2" y2="18.8" />
    </svg>
  );
}

function navLinkClass(active: boolean): string {
  return `inline-flex min-h-[44px] items-center text-[13px] font-medium transition-colors ${
    active
      ? "text-[var(--ink)] underline decoration-[var(--accent)] decoration-2 underline-offset-[10px]"
      : "text-[var(--muted)] hover:text-[var(--ink)]"
  }`;
}

export function SiteHeader({
  feeds,
  isDataStale,
  statusTriggerRef,
  onOpenStatus,
}: SiteHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileButtonRef = useRef<HTMLButtonElement | null>(null);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { dotClass, statusTitle } = getWorstStatusDotColor(feeds, isDataStale);
  const effectiveTheme = mounted ? theme : "dark";

  // Close the mobile menu when the route changes (render-time adjustment).
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  return (
    <header className="w-full border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 py-3.5 min-[700px]:px-6">
        {/* Brand mark + wordmark */}
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2.5 text-[18px] font-semibold tracking-tight text-[var(--ink)]"
        >
          <BrandMark />
          <span>{BRAND_CONFIG.name}</span>
        </Link>

        {/* Centered nav links (hidden below 700px) */}
        <nav
          aria-label="Market sections"
          className="hidden items-center gap-6 min-[700px]:flex"
        >
          {HEADER_NAV_LINKS.map((link) => {
            const active =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={navLinkClass(active)}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right controls: mobile menu + theme toggle + status CTA */}
        <div className="flex items-center gap-2.5">
          <button
            ref={mobileButtonRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--raise)] min-[700px]:hidden"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${effectiveTheme === "dark" ? "light" : "dark"} theme`}
            title={`Switch to ${effectiveTheme === "dark" ? "light" : "dark"} theme`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[var(--line)] bg-[var(--card)] px-3 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--raise)]"
          >
            {effectiveTheme === "dark" ? (
              <Sun className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            )}
          </button>

          <button
            ref={statusTriggerRef}
            type="button"
            onClick={onOpenStatus}
            title={statusTitle}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--cta-bg)] px-4 text-[13px] font-semibold text-[var(--cta-ink)] transition-opacity hover:opacity-90"
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${dotClass}`}
            />
            <span className="hidden sm:inline">Data status</span>
          </button>
        </div>
      </div>

      {/* Mobile nav panel */}
      {mobileOpen ? (
        <nav
          id="mobile-nav"
          aria-label="Market sections"
          className="border-t border-[var(--line)] bg-[var(--card)] px-4 py-2 min-[700px]:hidden"
        >
          <ul className="flex flex-col">
            {HEADER_NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] items-center border-b border-[var(--line)] text-[14px] font-medium last:border-b-0 ${
                      active ? "text-[var(--ink)]" : "text-[var(--muted)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
