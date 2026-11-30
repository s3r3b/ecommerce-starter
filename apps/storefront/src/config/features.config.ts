import type { FeaturesConfig } from "./schema"

export const featuresConfig: FeaturesConfig = {
  sections: {
    hero: true,
    categories: true,
    featuredProducts: true,
    promoSection: true,
    newsletter: true,
  },
  commerce: {
    enableSearch: true,
    enableCustomerAccounts: true,
    enablePromoCodes: true,
    enableBillingAddressToggle: true,
    itemsPerPage: 12,
  },
  promoBanner: {
    enabled: true,
    text: "Kod rabatowy demonstracyjny: TEST10 (-10% na wybrane produkty)",
    code: "TEST10",
  },
}
