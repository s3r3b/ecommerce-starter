import { z } from "zod"

export const StoreConfigSchema = z.object({
  storeName: z.string().min(1),
  companyName: z.string().min(1),
  logoText: z.string().min(1),
  logoImageUrl: z.string().optional(),
  faviconUrl: z.string().min(1),
  description: z.string().min(1),
  domain: z.string().url(),
  locale: z.string().min(2).default("pl-PL"),
  defaultCountryCode: z.string().length(2).default("pl"),
  defaultCurrencyCode: z.string().length(3).default("pln"),
  contact: z.object({
    email: z.string().email(),
    phone: z.string().min(5),
    addressLine1: z.string().min(1),
    postalCode: z.string().min(2),
    city: z.string().min(1),
    country: z.string().min(1),
    taxIdLabel: z.string().optional(),
  }),
  seo: z.object({
    titleTemplate: z.string().min(1),
    defaultTitle: z.string().min(1),
    defaultDescription: z.string().min(1),
  }),
})

export const ThemeConfigSchema = z.object({
  colors: z.object({
    background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    surface: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    border: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    text: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    mutedText: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accentForeground: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  typography: z.object({
    displayFont: z.string().min(1),
    bodyFont: z.string().min(1),
    monoFont: z.string().min(1),
  }),
  layout: z.object({
    containerMaxWidth: z.enum(["1080px", "1200px", "1320px"]),
    radius: z.enum(["none", "sm", "md"]),
    buttonStyle: z.enum(["sharp", "soft"]),
  }),
})

export const NavLinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
})

export const NavigationConfigSchema = z.object({
  headerLinks: z.array(NavLinkSchema).min(1).max(6),
  footerColumns: z.array(
    z.object({
      title: z.string().min(1),
      links: z.array(NavLinkSchema).min(1),
    })
  ),
  legalLinks: z.array(NavLinkSchema),
})

export const FeaturesConfigSchema = z.object({
  sections: z.object({
    hero: z.boolean(),
    categories: z.boolean(),
    featuredProducts: z.boolean(),
    promoSection: z.boolean(),
    newsletter: z.boolean(),
  }),
  commerce: z.object({
    enableSearch: z.boolean(),
    enableCustomerAccounts: z.boolean(),
    enablePromoCodes: z.boolean(),
    enableBillingAddressToggle: z.boolean(),
    itemsPerPage: z.number().int().min(4).max(48),
  }),
  promoBanner: z.object({
    enabled: z.boolean(),
    text: z.string().min(1),
    code: z.string().optional(),
  }),
})

export type StoreConfig = z.infer<typeof StoreConfigSchema>
export type ThemeConfig = z.infer<typeof ThemeConfigSchema>
export type NavigationConfig = z.infer<typeof NavigationConfigSchema>
export type FeaturesConfig = z.infer<typeof FeaturesConfigSchema>
