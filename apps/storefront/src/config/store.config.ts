import type { StoreConfig } from "./schema"

export const storeConfig: StoreConfig = {
  storeName: "TEST STORE",
  companyName: "TEST COMPANY Sp. z o.o.",
  logoText: "TEST LOGO",
  logoImageUrl: undefined,
  faviconUrl: "/favicon.ico",
  description:
    "TEST DESCRIPTION — Uniwersalny, neutralny szablon sklepu internetowego oparty o Next.js App Router i Medusa.js v2.",
  domain: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  locale: "pl-PL",
  defaultCountryCode: process.env.NEXT_PUBLIC_DEFAULT_REGION_COUNTRY || "pl",
  defaultCurrencyCode: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || "pln",
  contact: {
    email: "kontakt@example.com",
    phone: "+48 22 000 00 00",
    addressLine1: "ul. Przykładowa 1",
    postalCode: "00-001",
    city: "Warszawa",
    country: "Polska",
    taxIdLabel: "NIP: 000-000-00-00",
  },
  seo: {
    titleTemplate: "%s | TEST STORE",
    defaultTitle: "TEST STORE — Platforma e-commerce Next.js + Medusa v2",
    defaultDescription:
      "TEST DESCRIPTION — Neutralny starter e-commerce z obsługą PLN, dostaw, płatności testowych Stripe i konta klienta.",
  },
}
