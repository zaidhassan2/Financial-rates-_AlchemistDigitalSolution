export const BRAND_CONFIG = {
  name: "NarkhNama",
  lead: "Narkh",
  accent: "Nama",
  pageTitle: "Pakistan market rates",
  disclaimer:
    "Rates are for information only. Confirm with your dealer or bank before trading.",
  staleThresholdMinutes: 45,
} as const;

export const HEADER_NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/gold-silver", label: "Gold & Silver" },
  { href: "/currency", label: "Currency" },
  { href: "/fuel", label: "Fuel" },
  { href: "/crypto", label: "Crypto" },
  { href: "/psx", label: "PSX" },
] as const;
