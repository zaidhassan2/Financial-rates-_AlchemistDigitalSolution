import type { Metadata } from "next";
import { GoldSilverPage } from "@/components/pages/GoldSilverPage";

export const metadata: Metadata = {
  title: "Gold & Silver — NarkhNama",
  description:
    "International gold and silver spot prices plus Pakistan sarafa rates per tola and per 10 grams.",
};

export default function Page() {
  return <GoldSilverPage />;
}
