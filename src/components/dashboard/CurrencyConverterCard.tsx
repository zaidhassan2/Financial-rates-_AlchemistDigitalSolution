"use client";

import React, { useId, useState } from "react";
import { ArrowUpDown } from "lucide-react";
import { ErrorBlock, SkeletonCard } from "@/components/common/StateCard";
import { formatNumber, formatPktTimeOnly } from "@/lib/rates/format";
import type {
  BlockState,
  CurrencyBoardData,
  CurrencyCode,
} from "@/lib/rates/types";

interface CurrencyConverterCardProps {
  currencyData: CurrencyBoardData;
  state: BlockState;
  onRetry?: () => void;
}

const CURRENCIES: CurrencyCode[] = ["PKR", "USD", "EUR", "GBP", "SAR", "AED"];
const MAX_AMOUNT = 1_000_000_000;

export function CurrencyConverterCard({
  currencyData,
  state,
  onRetry,
}: CurrencyConverterCardProps) {
  const amountId = useId();
  const fromId = useId();
  const toId = useId();

  const [amountInput, setAmountInput] = useState("1000");
  const [fromCode, setFromCode] = useState<CurrencyCode>("USD");
  const [toCode, setToCode] = useState<CurrencyCode>("PKR");

  if (state === "loading") {
    return <SkeletonCard rows={4} />;
  }

  if (state === "error") {
    return <ErrorBlock title="Currency converter unavailable" onRetry={onRetry} />;
  }

  const getPkrRate = (code: CurrencyCode): number | null => {
    if (code === "PKR") return 1;
    const found = currencyData.rows.find((r) => r.code === code);
    return found?.interbankPkr ?? null;
  };

  const fromRatePkr = getPkrRate(fromCode);
  const toRatePkr = getPkrRate(toCode);

  const trimmed = amountInput.trim();
  const parsed = Number(trimmed);
  let inputError: string | null = null;
  if (trimmed === "") {
    inputError = "Enter an amount to convert.";
  } else if (!Number.isFinite(parsed) || parsed < 0) {
    inputError = "Amount must be zero or positive.";
  } else if (parsed > MAX_AMOUNT) {
    inputError = "Amount exceeds supported maximum.";
  }

  const unitRate =
    fromRatePkr !== null && toRatePkr !== null && toRatePkr > 0
      ? fromRatePkr / toRatePkr
      : null;

  const converted =
    unitRate !== null && inputError === null ? parsed * unitRate : null;

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  return (
    <section
      aria-labelledby="currency-conv-title"
      className="flex flex-col justify-between rounded-[12px] border border-[var(--line)] bg-[var(--card)] p-5"
    >
      <div>
        <h2
          id="currency-conv-title"
          className="mb-3 text-[16px] font-semibold text-[var(--ink)]"
        >
          Currency converter
        </h2>

        {/* Amount + From currency */}
        <div>
          <label
            htmlFor={amountId}
            className="mb-1.5 block text-[12px] font-medium text-[var(--muted)]"
          >
            Amount
          </label>
          <div className="flex items-stretch overflow-hidden rounded-[10px] border border-[var(--line)] bg-[var(--raise)] focus-within:border-[var(--accent)]">
            <input
              id={amountId}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              aria-describedby={inputError ? `${amountId}-err` : undefined}
              className="min-h-[44px] w-full min-w-0 bg-transparent px-3 text-[16px] font-medium tabular-nums text-[var(--ink)] outline-none min-[700px]:text-[14px]"
              placeholder="0.00"
            />
            <label htmlFor={fromId} className="sr-only">
              From currency
            </label>
            <select
              id={fromId}
              value={fromCode}
              onChange={(e) => setFromCode(e.target.value as CurrencyCode)}
              className="min-h-[44px] shrink-0 border-l border-[var(--line)] bg-[var(--raise)] px-3 text-[16px] font-semibold text-[var(--ink)] min-[700px]:text-[13px]"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
          {inputError ? (
            <p
              id={`${amountId}-err`}
              className="mt-1 text-[12px] text-[var(--down)]"
            >
              {inputError}
            </p>
          ) : null}
        </div>

        {/* Convert to + Swap button */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor={toId}
              className="text-[12px] font-medium text-[var(--muted)]"
            >
              Convert to
            </label>
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap currencies"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[10px] px-2.5 text-[12px] font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--raise)]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Swap</span>
            </button>
          </div>
          <select
            id={toId}
            value={toCode}
            onChange={(e) => setToCode(e.target.value as CurrencyCode)}
            className="min-h-[44px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--raise)] px-3 text-[16px] font-semibold text-[var(--ink)] min-[700px]:text-[14px]"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Result box */}
      <div className="mt-4 rounded-[10px] border border-[var(--line)] bg-[var(--raise)] p-4">
        <p className="text-[12px] font-medium text-[var(--muted)]">
          Interbank rate
        </p>
        <p className="mt-1 text-[20px] leading-tight font-bold tabular-nums text-[var(--accent)] min-[700px]:text-[28px]">
          {converted !== null
            ? `${toCode === "PKR" ? "Rs " : `${toCode} `}${formatNumber(
                converted,
                toCode === "PKR" ? 0 : 2
              )}`
            : "Unavailable"}
        </p>
        <p className="mt-1 text-[12px] tabular-nums text-[var(--muted)]">
          {unitRate !== null
            ? `1 ${fromCode} = ${formatNumber(unitRate, unitRate < 1 ? 4 : 2)} ${toCode}${
                currencyData.updatedAt
                  ? ` · ${formatPktTimeOnly(currencyData.updatedAt)}`
                  : ""
              }`
            : "Interbank rate currently unavailable"}
        </p>
      </div>
    </section>
  );
}
