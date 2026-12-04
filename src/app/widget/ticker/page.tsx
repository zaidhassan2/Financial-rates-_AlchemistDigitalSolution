import { StandaloneTickerPreview } from "@/components/ticker/StandaloneTickerWidget";
import type { ThemeMode } from "@/lib/rates/types";

export default async function TickerWidgetPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolved = await searchParams;
  const rawTheme = Array.isArray(resolved.theme)
    ? resolved.theme[0]
    : resolved.theme;

  const theme: ThemeMode = rawTheme === "light" ? "light" : "dark";

  return <StandaloneTickerPreview theme={theme} />;
}
