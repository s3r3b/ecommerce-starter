import type { Metadata } from "next"
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google"
import "@/styles/globals.css"
import { storefrontConfig, themeToCssVariables } from "@/config"
import { getDefaultRegion } from "@/modules/regions/api"
import { StorefrontProviders } from "@/components/providers/StorefrontProviders"
import { StoreHeader } from "@/components/layout/StoreHeader"
import { StoreFooter } from "@/components/layout/StoreFooter"
import { CartDrawer } from "@/components/cart/CartDrawer"

const displaySans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
})

const monoFont = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: storefrontConfig.store.seo.defaultTitle,
    template: storefrontConfig.store.seo.titleTemplate,
  },
  description: storefrontConfig.store.seo.defaultDescription,
  openGraph: {
    title: storefrontConfig.store.seo.defaultTitle,
    description: storefrontConfig.store.seo.defaultDescription,
    type: "website",
    locale: storefrontConfig.store.locale,
  },
}

export default async function StorefrontRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cssVars = themeToCssVariables(storefrontConfig.theme) as React.CSSProperties
  const regionRes = await getDefaultRegion()

  return (
    <html lang="pl" className={`${displaySans.variable} ${monoFont.variable}`}>
      <body
        style={cssVars}
        suppressHydrationWarning
        className="min-h-screen flex flex-col bg-white text-neutral-950 font-sans antialiased"
      >
        <StorefrontProviders
          initialRegion={regionRes.ok ? regionRes.data : null}
          initialBackendReachable={regionRes.ok}
        >
          <StoreHeader />
          <main className="flex-1">{children}</main>
          <StoreFooter />
          <CartDrawer />
        </StorefrontProviders>
      </body>
    </html>
  )
}
