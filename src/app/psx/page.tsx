import type { Metadata } from "next";
import { PsxPage } from "@/components/pages/PsxPage";

export const metadata: Metadata = {
  title: "PSX — NarkhNama",
  description:
    "KSE-100 index value, point and percent change, and trend from the Pakistan Stock Exchange.",
};

export default function Page() {
  return <PsxPage />;
}
