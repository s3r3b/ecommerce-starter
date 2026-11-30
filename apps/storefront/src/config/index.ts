import {
  FeaturesConfigSchema,
  NavigationConfigSchema,
  StoreConfigSchema,
  ThemeConfigSchema,
  type FeaturesConfig,
  type NavigationConfig,
  type StoreConfig,
  type ThemeConfig,
} from "./schema"
import { storeConfig as rawStoreConfig } from "./store.config"
import { themeConfig as rawThemeConfig } from "./theme.config"
import { navigationConfig as rawNavigationConfig } from "./navigation.config"
import { featuresConfig as rawFeaturesConfig } from "./features.config"

export interface ValidatedStorefrontConfig {
  store: StoreConfig
  theme: ThemeConfig
  navigation: NavigationConfig
  features: FeaturesConfig
}

export function validateStorefrontConfig(input: {
  store: StoreConfig
  theme: ThemeConfig
  navigation: NavigationConfig
  features: FeaturesConfig
}): ValidatedStorefrontConfig {
  return {
    store: StoreConfigSchema.parse(input.store),
    theme: ThemeConfigSchema.parse(input.theme),
    navigation: NavigationConfigSchema.parse(input.navigation),
    features: FeaturesConfigSchema.parse(input.features),
  }
}

export function getValidatedStorefrontConfig(): ValidatedStorefrontConfig {
  return validateStorefrontConfig({
    store: rawStoreConfig,
    theme: rawThemeConfig,
    navigation: rawNavigationConfig,
    features: rawFeaturesConfig,
  })
}

export function getRadiusValue(radius: ThemeConfig["layout"]["radius"]): string {
  switch (radius) {
    case "none":
      return "0px"
    case "sm":
      return "0.25rem"
    case "md":
      return "0.5rem"
  }
}

export function themeToCssVariables(theme: ThemeConfig): Record<string, string> {
  return {
    "--store-bg": theme.colors.background,
    "--store-surface": theme.colors.surface,
    "--store-border": theme.colors.border,
    "--store-text": theme.colors.text,
    "--store-muted": theme.colors.mutedText,
    "--store-accent": theme.colors.accent,
    "--store-accent-fg": theme.colors.accentForeground,
    "--store-radius": getRadiusValue(theme.layout.radius),
    "--store-container-max": theme.layout.containerMaxWidth,
  }
}

export const storefrontConfig = getValidatedStorefrontConfig()
