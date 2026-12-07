import type { Metadata } from "next";
import { EmbedPage } from "@/components/pages/EmbedPage";

export const metadata: Metadata = {
  title: "Embed — NarkhNama",
  description:
    "Embed the live Pakistan market rates ticker on your website with a single iframe.",
};

export default function Page() {
  return <EmbedPage />;
}
