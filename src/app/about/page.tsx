import type { Metadata } from "next";
import { SiteShell } from "@/components/layout/SiteShell";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: "About — NarkhNama",
  description:
    "Data sources, update schedule and how to read estimated, static and stale rates on NarkhNama.",
};

const SOURCES = [
  {
    area: "International gold & silver",
    source: "gold-api.com (primary), Swissquote public feed (fallback)",
    cadence: "Every 15–30 minutes",
  },
  {
    area: "Pakistan gold & silver (Sarafa)",
    source: "forex.pk bullion rates, spot × USD/PKR formula",
    cadence: "Daily",
  },
  {
    area: "Currency (interbank & open market)",
    source: "forex.com.pk published rate tables",
    cadence: "Daily, ~7:55 AM PKT",
  },
  {
    area: "Fuel",
    source: "Published OGRA / fuel schedule (static config)",
    cadence: "On revision notification",
  },
  {
    area: "Crypto",
    source: "CoinGecko public API (primary), Binance (fallback)",
    cadence: "Every 15–30 minutes",
  },
  {
    area: "PSX KSE-100",
    source: "dps.psx.com.pk public data portal",
    cadence: "Every 15–30 minutes during market hours",
  },
];

const STATUS_MEANINGS = [
  {
    label: "Live",
    description:
      "Value came directly from the named source within its expected update interval.",
  },
  {
    label: "Estimated",
    description:
      "Value is derived by formula (e.g. international spot × USD/PKR, or karat ratio of the 24K rate). It excludes local premiums, duties and making charges.",
  },
  {
    label: "Static",
    description:
      "Value comes from a published schedule that does not change continuously (e.g. fuel prices). The effective date is always shown.",
  },
  {
    label: "Stale",
    description:
      "The source has not refreshed within its expected interval. The last known good value is shown with its timestamp — it may be outdated.",
  },
];

export default function AboutPage() {
  return (
    <SiteShell>
      <div className="mb-4">
        <h1 className="text-[20px] font-semibold text-[var(--ink)]">About</h1>
        <p className="text-[12px] text-[var(--muted)]">
          How {BRAND_CONFIG.name} collects, labels and updates market rates.
        </p>
      </div>

      <div className="space-y-4">
        <section
          aria-labelledby="about-sources"
          className="overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--card)]"
        >
          <div className="border-b border-[var(--line)] px-5 py-3.5">
            <h2
              id="about-sources"
              className="text-[16px] font-semibold text-[var(--ink)]"
            >
              Data sources
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
                  <th scope="col" className="px-5 py-2.5 font-medium">
                    Area
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Source
                  </th>
                  <th scope="col" className="px-5 py-2.5 text-right font-medium">
                    Update schedule
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {SOURCES.map((s) => (
                  <tr key={s.area}>
                    <td className="px-5 py-2.5 font-medium text-[var(--ink)]">
                      {s.area}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--muted)]">
                      {s.source}
                    </td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-[var(--muted)]">
                      {s.cadence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="about-status"
          className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
        >
          <h2
            id="about-status"
            className="mb-3 text-[16px] font-semibold text-[var(--ink)]"
          >
            What the labels mean
          </h2>
          <dl className="grid grid-cols-1 gap-4 min-[700px]:grid-cols-2">
            {STATUS_MEANINGS.map((s) => (
              <div
                key={s.label}
                className="rounded-[10px] border border-[var(--line)] bg-[var(--raise)] p-4"
              >
                <dt className="text-[13px] font-semibold text-[var(--accent)]">
                  {s.label}
                </dt>
                <dd className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
                  {s.description}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          aria-labelledby="about-disclaimer"
          className="rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
        >
          <h2
            id="about-disclaimer"
            className="mb-2 text-[16px] font-semibold text-[var(--ink)]"
          >
            Disclaimer
          </h2>
          <p className="text-[13px] leading-relaxed text-[var(--muted)]">
            {BRAND_CONFIG.disclaimer} Rates are collected automatically from
            public sources and may contain errors or delays. Always confirm
            with your bank, dealer or the relevant authority before making any
            financial decision.
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
