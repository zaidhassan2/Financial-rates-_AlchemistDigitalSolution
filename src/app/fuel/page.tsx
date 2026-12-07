import type { Metadata } from "next";
import { FuelPage } from "@/components/pages/FuelPage";

export const metadata: Metadata = {
  title: "Fuel — NarkhNama",
  description:
    "Petrol, high-speed diesel, kerosene and light diesel prices per litre in Pakistan.",
};

export default function Page() {
  return <FuelPage />;
}
