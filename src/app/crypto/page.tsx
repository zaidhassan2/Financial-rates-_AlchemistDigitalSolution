import type { Metadata } from "next";
import { CryptoPage } from "@/components/pages/CryptoPage";

export const metadata: Metadata = {
  title: "Crypto — NarkhNama",
  description:
    "Bitcoin, Ethereum and Tether prices in USD and PKR with 24h change and trends.",
};

export default function Page() {
  return <CryptoPage />;
}
