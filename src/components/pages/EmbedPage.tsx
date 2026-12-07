"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { SiteShell } from "@/components/layout/SiteShell";
import type { ThemeMode } from "@/lib/rates/types";

export function EmbedPage() {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(
      () => setOrigin(window.location.origin),
      0
    );
    return () => window.clearTimeout(id);
  }, []);

  const snippet = origin
    ? `<iframe src="${origin}/widget/ticker?theme=${theme}" width="100%" height="46" style="border:0" loading="lazy" title="Live market rates"></iframe>`
    : "";

  const copySnippet = async () => {
    if (!snippet) return;
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <SiteShell>
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">
          Embed the ticker
        </h1>
        <p className="text-[12px] text-[var(--muted)]">
          Drop the live market ticker into any website with one iframe.
        </p>
      </div>

      <div className="space-y-4">
        <section
          aria-labelledby="embed-preview-title"
          className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="embed-preview-title"
              className="text-[16px] font-semibold text-[var(--ink)]"
            >
              Preview
            </h2>
            <div
              role="group"
              aria-label="Widget theme"
              className="inline-flex overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--raise)]"
            >
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  aria-pressed={theme === t}
                  className={`min-h-[44px] px-4 text-[12px] font-semibold capitalize transition-colors ${
                    theme === t
                      ? "bg-[var(--accent)] text-[var(--ink-on-gold)]"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-[10px] border border-[var(--line)]">
            {origin ? (
              <iframe
                key={theme}
                src={`/widget/ticker?theme=${theme}`}
                title={`Live market rates ticker (${theme} theme)`}
                width="100%"
                height="46"
                style={{ border: 0, display: "block" }}
                loading="lazy"
              />
            ) : (
              <div className="h-[46px] w-full bg-[var(--raise)]" />
            )}
          </div>
          <p className="mt-2 text-[12px] text-[var(--muted)]">
            This is the real widget — what you see is what your visitors get.
          </p>
        </section>

        <section
          aria-labelledby="embed-code-title"
          className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="embed-code-title"
              className="text-[16px] font-semibold text-[var(--ink)]"
            >
              Embed code
            </h2>
            <button
              type="button"
              onClick={copySnippet}
              disabled={!snippet}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--raise)] px-3.5 text-[12px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] disabled:opacity-50"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[var(--up)]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <pre className="overflow-x-auto rounded-[10px] border border-[var(--line)] bg-[var(--raise)] p-4 text-[12px] leading-relaxed text-[var(--ink)]">
            <code>{snippet || "…"}</code>
          </pre>

          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[12px] text-[var(--muted)]">
            <li>
              Change <code className="text-[var(--ink)]">theme=dark</code> to{" "}
              <code className="text-[var(--ink)]">theme=light</code> for the
              light theme.
            </li>
            <li>The widget is 46px tall and scrolls automatically.</li>
            <li>
              Framing is allowed on <code className="text-[var(--ink)]">/widget/ticker</code>{" "}
              only — other pages cannot be iframed.
            </li>
          </ul>
        </section>
      </div>
    </SiteShell>
  );
}
