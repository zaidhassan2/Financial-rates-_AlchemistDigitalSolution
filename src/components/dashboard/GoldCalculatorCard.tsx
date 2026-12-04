"use client";

import React, { useId, useState } from "react";
import { calcGoldWeightValue } from "@/lib/rates/formulas";
import { formatNumber, formatPkr } from "@/lib/rates/format";
import type { BlockState, GoldKarat, MetalBoardData } from "@/lib/rates/types";
import { ErrorBlock, SkeletonCard } from "@/components/common/StateCard";

interface GoldCalculatorCardProps {
  goldData: MetalBoardData;
  state: BlockState;
  onRetry?: () => void;
}

const KARATS: GoldKarat[] = [24, 22, 21, 18];
const MAX_WEIGHT_INPUT = 100_000;

export function GoldCalculatorCard({
  goldData,
  state,
  onRetry,
}: GoldCalculatorCardProps) {
  const inputId = useId();
  const [weightInput, setWeightInput] = useState("2.00");
  const [unit, setUnit] = useState<"tola" | "gram">("tola");
  const [karat, setKarat] = useState<GoldKarat>(22);

  if (state === "loading") {
    return <SkeletonCard rows={4} />;
  }

  if (state === "error") {
    return <ErrorBlock title="Gold calculator unavailable" onRetry={onRetry} />;
  }

  const row24 = goldData.rows.find((r) => r.karat === 24);
  const perTola24 = row24?.perTolaPkr ?? null;

  const trimmed = weightInput.trim();
  const parsed = Number(trimmed);
  let inputError: string | null = null;
  if (trimmed === "") {
    inputError = "Enter a weight to calculate value.";
  } else if (!Number.isFinite(parsed) || parsed < 0) {
    inputError = "Weight must be zero or positive.";
  } else if (parsed > MAX_WEIGHT_INPUT) {
    inputError = `Enter a weight up to ${formatNumber(MAX_WEIGHT_INPUT, 0)}.`;
  }

  const computed =
    perTola24 !== null && inputError === null
      ? calcGoldWeightValue({
          weight: parsed,
          unit,
          karat,
          perTola24kPkr: perTola24,
        })
      : null;

  return (
    <section
      aria-labelledby="gold-calc-title"
      className="flex flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div>
        <h2
          id="gold-calc-title"
          className="mb-3 text-[16px] font-semibold text-[var(--ink)]"
        >
          Gold calculator
        </h2>

        {/* Weight input + unit switch */}
        <div>
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-[12px] font-medium text-[var(--muted)]"
          >
            Weight
          </label>
          <div className="flex items-stretch overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--raise)] focus-within:border-[var(--accent)]">
            <input
              id={inputId}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              aria-describedby={inputError ? `${inputId}-err` : undefined}
              className="min-h-[44px] w-full min-w-0 bg-transparent px-3 text-[16px] font-medium tabular-nums text-[var(--ink)] outline-none min-[700px]:text-[14px]"
              placeholder="0.00"
            />
            <div
              role="group"
              aria-label="Weight unit"
              className="flex shrink-0 border-l border-[var(--line)]"
            >
              <button
                type="button"
                onClick={() => setUnit("tola")}
                aria-pressed={unit === "tola"}
                className={`min-h-[44px] px-3 text-[12px] font-semibold transition-colors ${
                  unit === "tola"
                    ? "bg-[var(--accent)] text-[var(--ink-on-gold)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Tola
              </button>
              <button
                type="button"
                onClick={() => setUnit("gram")}
                aria-pressed={unit === "gram"}
                className={`min-h-[44px] px-3 text-[12px] font-semibold transition-colors ${
                  unit === "gram"
                    ? "bg-[var(--accent)] text-[var(--ink-on-gold)]"
                    : "text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                Gram
              </button>
            </div>
          </div>
          {inputError ? (
            <p
              id={`${inputId}-err`}
              className="mt-1 text-[12px] text-[var(--down)]"
            >
              {inputError}
            </p>
          ) : null}
        </div>

        {/* Purity selector */}
        <div className="mt-3">
          <span className="mb-1.5 block text-[12px] font-medium text-[var(--muted)]">
            Purity
          </span>
          <div
            role="group"
            aria-label="Gold purity karat"
            className="grid grid-cols-4 gap-1.5"
          >
            {KARATS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKarat(k)}
                aria-pressed={karat === k}
                className={`min-h-[44px] rounded-[10px] border text-[12px] font-semibold transition-colors ${
                  karat === k
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--ink-on-gold)]"
                    : "border-[var(--line)] bg-[var(--raise)] text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {k}K
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Result panel */}
      <div className="mt-4 rounded-[10px] border border-[var(--line)] bg-[var(--raise)] p-4">
        <p className="text-[12px] font-medium text-[var(--muted)]">
          Estimated value
          {goldData.isEstimated ? " · Formula rate" : " · Sarafa rate"}
        </p>
        <p className="mt-1 text-[20px] leading-tight font-bold tabular-nums text-[var(--accent)] min-[700px]:text-[28px]">
          {computed ? formatPkr(computed.estimatedPkr, 0) : "Unavailable"}
        </p>
        <p className="mt-1 text-[12px] tabular-nums text-[var(--muted)]">
          {computed
            ? `${computed.equivalentGrams.toFixed(3)} g · excludes making charges`
            : "Excludes making charges"}
        </p>
      </div>
    </section>
  );
}
