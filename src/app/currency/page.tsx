import type { Metadata } from "next";
import { CurrencyPage } from "@/components/pages/CurrencyPage";

export const metadata: Metadata = {
  title: "Currency — NarkhNama",
  description:
    "PKR exchange rates: interbank and open market buy/sell for USD, EUR, GBP, SAR and AED, plus converter and trends.",
};

export default function Page() {
  return <CurrencyPage />;
}
