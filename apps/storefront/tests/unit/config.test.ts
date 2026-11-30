import test from "node:test"
import assert from "node:assert/strict"
import {
  getRadiusValue,
  getValidatedStorefrontConfig,
  themeToCssVariables,
  validateStorefrontConfig,
} from "../../src/config"
import { storeConfig } from "../../src/config/store.config"
import { themeConfig } from "../../src/config/theme.config"
import { navigationConfig } from "../../src/config/navigation.config"
import { featuresConfig } from "../../src/config/features.config"

test("storefront default configuration passes Zod validation", () => {
  const cfg = getValidatedStorefrontConfig()
  assert.equal(cfg.store.storeName, "TEST STORE")
  assert.equal(cfg.store.defaultCountryCode, "pl")
  assert.equal(cfg.store.defaultCurrencyCode, "pln")
  assert.equal(cfg.theme.colors.background, "#FFFFFF")
})

test("validateStorefrontConfig rejects invalid hex colors", () => {
  assert.throws(() =>
    validateStorefrontConfig({
      store: storeConfig,
      theme: {
        ...themeConfig,
        colors: { ...themeConfig.colors, background: "not-a-color" },
      },
      navigation: navigationConfig,
      features: featuresConfig,
    })
  )
})

test("themeToCssVariables maps theme tokens accurately", () => {
  const vars = themeToCssVariables(themeConfig)
  assert.equal(vars["--store-bg"], "#FFFFFF")
  assert.equal(vars["--store-accent"], "#111111")
  assert.equal(vars["--store-radius"], getRadiusValue(themeConfig.layout.radius))
  assert.equal(vars["--store-container-max"], "1200px")
})
