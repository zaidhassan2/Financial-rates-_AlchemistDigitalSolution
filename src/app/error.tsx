"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-[var(--ink)]">
      <h1 className="text-[24px] font-semibold">Something went wrong</h1>
      <p className="mt-2 max-w-md text-center text-[13px] text-[var(--muted)]">
        An unexpected error occurred while loading this page.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--cta-bg)] px-5 text-[13px] font-semibold text-[var(--cta-ink)] transition-opacity hover:opacity-90"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[var(--line)] bg-[var(--card)] px-5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)]"
        >
          Back to {BRAND_CONFIG.name}
        </Link>
      </div>
    </div>
  );
}
