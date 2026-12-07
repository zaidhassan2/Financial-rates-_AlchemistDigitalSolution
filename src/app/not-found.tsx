import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 text-[var(--ink)]">
      <p className="text-[13px] font-semibold tracking-widest text-[var(--accent)] uppercase">
        404
      </p>
      <h1 className="mt-2 text-[24px] font-semibold">Page not found</h1>
      <p className="mt-2 max-w-md text-center text-[13px] text-[var(--muted)]">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[var(--cta-bg)] px-5 text-[13px] font-semibold text-[var(--cta-ink)] transition-opacity hover:opacity-90"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to {BRAND_CONFIG.name}
      </Link>
    </div>
  );
}
