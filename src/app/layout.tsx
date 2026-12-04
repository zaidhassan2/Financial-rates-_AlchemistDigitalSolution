import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { BRAND_CONFIG } from "@/config/brand";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${BRAND_CONFIG.name} — Pakistan & International Market Rates`,
  description:
    "Automated financial & market rates hub for Gold, Silver, Currency, Fuel, Crypto, and PSX KSE-100.",
};

const themeInitScript = `
(function() {
  try {
    var params = new URLSearchParams(window.location.search);
    var urlTheme = params.get('theme');
    if (urlTheme === 'dark' || urlTheme === 'light') {
      document.documentElement.dataset.theme = urlTheme;
      return;
    }
    var saved = localStorage.getItem('narkhnama-theme');
    var theme = (saved === 'light' || saved === 'dark') ? saved : 'dark';
    document.documentElement.dataset.theme = theme;
  } catch (e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={inter.variable}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
