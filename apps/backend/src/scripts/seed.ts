import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createPricePreferencesWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createPromotionsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updatePricePreferencesWorkflow,
  updateStoresWorkflow,
  updateTaxRatesWorkflow,
} from "@medusajs/medusa/core-flows"
import { getPolishTaxConfig } from "../lib/config-helpers"

export default async function seedDemoData({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const storeModuleService = container.resolve(Modules.STORE)
  const salesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
  const regionModuleService = container.resolve(Modules.REGION)
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT)
  const productModuleService = container.resolve(Modules.PRODUCT)
  const promotionModuleService = container.resolve(Modules.PROMOTION)
  const apiKeyModuleService = container.resolve(Modules.API_KEY)
  const pricingModuleService = container.resolve(Modules.PRICING)
  const taxModuleService = container.resolve(Modules.TAX)
  const stockLocationModuleService = container.resolve(Modules.STOCK_LOCATION)

  const taxConfig = getPolishTaxConfig(process.env)
  const hasStripe = Boolean(process.env.STRIPE_API_KEY?.trim())

  logger.info("=== [ECOMMERCE-STARTER] Rozpoczynanie powtarzalnego seeda danych (Polska / PLN) ===")

  // 1. Store & Default Currency (PLN)
  const [store] = await storeModuleService.listStores()
  if (store) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          name: store.name || "TEST STORE",
          supported_currencies: [
            { currency_code: "pln", is_default: true },
            { currency_code: "eur", is_default: false },
          ],
        },
      },
    })
    logger.info(`[Seed] Skonfigurowano sklep: ${store.name || "TEST STORE"} (waluta domyślna: PLN)`)
  }

  // 2. Sales Channel
  let [defaultSalesChannel] = await salesChannelModuleService.listSalesChannels({
    name: "Default Sales Channel",
  })

  if (!defaultSalesChannel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: {
        salesChannelsData: [
          {
            name: "Default Sales Channel",
            description: "Główny kanał sprzedaży storefrontu Next.js",
          },
        ],
      },
    })
    defaultSalesChannel = result[0]
    logger.info(`[Seed] Utworzono kanał sprzedaży: ${defaultSalesChannel.id}`)
  } else {
    logger.info(`[Seed] Istniejący kanał sprzedaży: ${defaultSalesChannel.id}`)
  }

  // 3. Region: Polska (PLN)
  const existingRegions = await regionModuleService.listRegions({ name: "Polska" })
  let polandRegion = existingRegions[0]

  if (!polandRegion) {
    const paymentProviders = hasStripe
      ? ["pp_stripe_stripe", "pp_system_default"]
      : ["pp_system_default"]

    const { result } = await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "Polska",
            currency_code: "pln",
            countries: ["pl"],
            payment_providers: paymentProviders,
            automatic_taxes: true,
          },
        ],
      },
    })
    polandRegion = result[0]
    logger.info(`[Seed] Utworzono region Polska (${polandRegion.id})`)
  } else {
    logger.info(`[Seed] Istniejący region Polska (${polandRegion.id})`)
    if (hasStripe) {
      const { updateRegionsWorkflow } = await import("@medusajs/medusa/core-flows")
      await updateRegionsWorkflow(container).run({
        input: {
          selector: { id: polandRegion.id },
          update: {
            payment_providers: ["pp_stripe_stripe", "pp_system_default"],
          },
        },
      })
      logger.info("[Seed] Zaktualizowano dostawców płatności dla regionu Polska (dodano Stripe)")
    }
  }

  // 3b. Price Preferences (Apply MEDUSA_TAX_INCLUSIVE for Polska region & PLN currency)
  const priceTargets: Array<{ attribute: "region_id" | "currency_code"; value: string }> = [
    { attribute: "region_id", value: polandRegion.id },
    { attribute: "currency_code", value: "pln" },
  ]
  for (const target of priceTargets) {
    const existingPrefs = await pricingModuleService.listPricePreferences({
      attribute: target.attribute,
      value: target.value,
    })
    if (existingPrefs.length === 0) {
      await createPricePreferencesWorkflow(container).run({
        input: [
          {
            attribute: target.attribute,
            value: target.value,
            is_tax_inclusive: taxConfig.isTaxInclusive,
          },
        ],
      })
    } else if (existingPrefs[0].is_tax_inclusive !== taxConfig.isTaxInclusive) {
      await updatePricePreferencesWorkflow(container).run({
        input: {
          selector: { id: existingPrefs[0].id },
          update: { is_tax_inclusive: taxConfig.isTaxInclusive },
        },
      })
    }
  }
  logger.info(
    `[Seed] Ustawiono preferencję cenową VAT inclusive=${taxConfig.isTaxInclusive} dla regionu Polska i waluty PLN`
  )

  // 4. Tax Region: PL (jawnie konfigurowalna i aktualizowana stawka)
  const existingTaxRegions = await taxModuleService.listTaxRegions({
    country_code: taxConfig.countryCode,
  })
  if (existingTaxRegions.length === 0) {
    await createTaxRegionsWorkflow(container).run({
      input: [
        {
          country_code: taxConfig.countryCode,
          default_tax_rate: {
            rate: taxConfig.defaultRate,
            code: `VAT_${taxConfig.defaultRate}`,
            name: `Stawka bazowa VAT ${taxConfig.defaultRate}% (konfigurowalna)`,
          },
        },
      ],
    })
    logger.info(`[Seed] Utworzono region podatkowy PL ze stawką ${taxConfig.defaultRate}%`)
  } else {
    const existingRates = await taxModuleService.listTaxRates({
      tax_region_id: existingTaxRegions[0].id,
    })
    const defaultRate = existingRates.find((taxRate) => taxRate.is_default)
    if (defaultRate && defaultRate.rate !== taxConfig.defaultRate) {
      await updateTaxRatesWorkflow(container).run({
        input: {
          selector: { id: defaultRate.id },
          update: {
            rate: taxConfig.defaultRate,
            code: `VAT_${taxConfig.defaultRate}`,
            name: `Stawka bazowa VAT ${taxConfig.defaultRate}% (konfigurowalna)`,
          },
        },
      })
      logger.info(`[Seed] Zaktualizowano stawkę bazową VAT dla PL na ${taxConfig.defaultRate}%`)
    }
  }

  // 5. Stock Location (Magazyn Główny Polska)
  const existingLocations = await stockLocationModuleService.listStockLocations({
    name: "Magazyn Główny Polska",
  })
  let stockLocation = existingLocations[0]

  if (!stockLocation) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: "Magazyn Główny Polska",
            address: {
              address_1: "ul. Przykładowa 1",
              city: "Warszawa",
              country_code: "pl",
              postal_code: "00-001",
            },
          },
        ],
      },
    })
    stockLocation = result[0]

    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: {
        id: stockLocation.id,
        add: [defaultSalesChannel.id],
      },
    })

    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    })

    logger.info(`[Seed] Utworzono magazyn: ${stockLocation.name}`)
  }

  // 6. Shipping Profile & Fulfillment Set & Shipping Options
  const existingProfiles = await fulfillmentModuleService.listShippingProfiles({
    name: "Default Shipping Profile",
  })
  let shippingProfile = existingProfiles[0]

  if (!shippingProfile) {
    const { result } = await createShippingProfilesWorkflow(container).run({
      input: {
        data: [
          {
            name: "Default Shipping Profile",
            type: "default",
          },
        ],
      },
    })
    shippingProfile = result[0]
  }

  const existingFulfillmentSets = await fulfillmentModuleService.listFulfillmentSets({
    name: "Dostawy Polska",
  })

  if (existingFulfillmentSets.length === 0) {
    const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
      name: "Dostawy Polska",
      type: "shipping",
      service_zones: [
        {
          name: "Polska",
          geo_zones: [{ country_code: "pl", type: "country" }],
        },
      ],
    })

    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocation.id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
    })

    const serviceZoneId = fulfillmentSet.service_zones[0].id

    await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: "Kurier Standard (2–3 dni robocze)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Standard",
            description: "Dostawa kurierska na terenie Polski",
            code: "kurier-standard",
          },
          prices: [
            { currency_code: "pln", amount: 19.99 },
            { region_id: polandRegion.id, amount: 19.99 },
          ],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
        {
          name: "Kurier Ekspres (24h)",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Ekspres",
            description: "Priorytetowa dostawa następnego dnia roboczego",
            code: "kurier-ekspres",
          },
          prices: [
            { currency_code: "pln", amount: 29.99 },
            { region_id: polandRegion.id, amount: 29.99 },
          ],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
        {
          name: "Odbiór w punkcie",
          price_type: "flat",
          provider_id: "manual_manual",
          service_zone_id: serviceZoneId,
          shipping_profile_id: shippingProfile.id,
          type: {
            label: "Punkt",
            description: "Odbiór w wybranym punkcie odbioru",
            code: "odbior-punkt",
          },
          prices: [
            { currency_code: "pln", amount: 12.99 },
            { region_id: polandRegion.id, amount: 12.99 },
          ],
          rules: [
            { attribute: "enabled_in_store", value: "true", operator: "eq" },
            { attribute: "is_return", value: "false", operator: "eq" },
          ],
        },
      ],
    })
    logger.info("[Seed] Utworzono 3 metody dostawy dla Polski (PLN)")
  }

  // 7. Categories (minimum 3)
  const categoryDefinitions = [
    { name: "TEST CATEGORY 1", handle: "test-category-1", description: "TEST DESCRIPTION — Kategoria bazowa 1" },
    { name: "TEST CATEGORY 2", handle: "test-category-2", description: "TEST DESCRIPTION — Kategoria bazowa 2" },
    { name: "TEST CATEGORY 3", handle: "test-category-3", description: "TEST DESCRIPTION — Kategoria bazowa 3" },
  ]

  const existingCategories = await productModuleService.listProductCategories({
    handle: categoryDefinitions.map((c) => c.handle),
  })
  const existingCatHandles = new Set(existingCategories.map((c) => c.handle))
  const missingCategories = categoryDefinitions.filter((c) => !existingCatHandles.has(c.handle))

  if (missingCategories.length > 0) {
    await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missingCategories.map((c) => ({
          ...c,
          is_active: true,
        })),
      },
    })
    logger.info(`[Seed] Dodano ${missingCategories.length} kategorii demonstracyjnych`)
  }

  const allCategories = await productModuleService.listProductCategories({
    handle: categoryDefinitions.map((c) => c.handle),
  })
  const catByHandle = new Map(allCategories.map((c) => [c.handle, c]))

  // 8. Collections (minimum 2)
  const collectionDefinitions = [
    { title: "TEST COLLECTION 1", handle: "test-collection-1" },
    { title: "TEST COLLECTION 2", handle: "test-collection-2" },
  ]

  const existingCollections = await productModuleService.listProductCollections({
    handle: collectionDefinitions.map((c) => c.handle),
  })
  const existingColHandles = new Set(existingCollections.map((c) => c.handle))
  const missingCollections = collectionDefinitions.filter((c) => !existingColHandles.has(c.handle))

  if (missingCollections.length > 0) {
    await createCollectionsWorkflow(container).run({
      input: {
        collections: missingCollections,
      },
    })
    logger.info(`[Seed] Dodano ${missingCollections.length} kolekcji demonstracyjnych`)
  }

  const allCollections = await productModuleService.listProductCollections({
    handle: collectionDefinitions.map((c) => c.handle),
  })
  const colByHandle = new Map(allCollections.map((c) => [c.handle, c]))

  // 9. Products (6 neutral demo products in PLN with variants & stock)
  const productHandles = [
    "test-product-1",
    "test-product-2",
    "test-product-3",
    "test-product-4",
    "test-product-5",
    "test-product-6",
  ]

  const existingProducts = await productModuleService.listProducts({
    handle: productHandles,
  })

  if (existingProducts.length === 0) {
    await createProductsWorkflow(container).run({
      input: {
        products: [
          {
            title: "TEST PRODUCT 1",
            handle: "test-product-1",
            subtitle: "Neutralny produkt testowy — wariant standardowy",
            description: "TEST DESCRIPTION. Neutralny produkt demonstracyjny z obsługą wariantów rozmiarowych i stanów magazynowych w walucie PLN.",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            thumbnail: "/images/product-1.svg",
            images: [{ url: "/images/product-1.svg" }, { url: "/images/product-2.svg" }],
            category_ids: catByHandle.get("test-category-1") ? [catByHandle.get("test-category-1")!.id] : [],
            collection_id: colByHandle.get("test-collection-1")?.id,
            sales_channels: [{ id: defaultSalesChannel.id }],
            options: [{ title: "Rozmiar", values: ["S", "M", "L"] }],
            variants: [
              { title: "S", sku: "TEST-P1-S", manage_inventory: true, options: { Rozmiar: "S" }, prices: [{ amount: 149, currency_code: "pln" }] },
              { title: "M", sku: "TEST-P1-M", manage_inventory: true, options: { Rozmiar: "M" }, prices: [{ amount: 149, currency_code: "pln" }] },
              { title: "L", sku: "TEST-P1-L", manage_inventory: true, options: { Rozmiar: "L" }, prices: [{ amount: 159, currency_code: "pln" }] },
            ],
          },
          {
            title: "TEST PRODUCT 2",
            handle: "test-product-2",
            subtitle: "Minimalistyczny obiekt użytkowy",
            description: "TEST DESCRIPTION. Produkt demonstracyjny kategorii 1 z dwoma wariantami wykończenia.",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            thumbnail: "/images/product-2.svg",
            images: [{ url: "/images/product-2.svg" }],
            category_ids: catByHandle.get("test-category-1") ? [catByHandle.get("test-category-1")!.id] : [],
            collection_id: colByHandle.get("test-collection-1")?.id,
            sales_channels: [{ id: defaultSalesChannel.id }],
            options: [{ title: "Wariant", values: ["Czarny", "Szary"] }],
            variants: [
              { title: "Czarny", sku: "TEST-P2-BLK", manage_inventory: true, options: { Wariant: "Czarny" }, prices: [{ amount: 229, currency_code: "pln" }] },
              { title: "Szary", sku: "TEST-P2-GRY", manage_inventory: true, options: { Wariant: "Szary" }, prices: [{ amount: 229, currency_code: "pln" }] },
            ],
          },
          {
            title: "TEST PRODUCT 3",
            handle: "test-product-3",
            subtitle: "Akcesorium modułowe",
            description: "TEST DESCRIPTION. Neutralny produkt demonstracyjny kategorii 2.",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            thumbnail: "/images/product-3.svg",
            images: [{ url: "/images/product-3.svg" }],
            category_ids: catByHandle.get("test-category-2") ? [catByHandle.get("test-category-2")!.id] : [],
            collection_id: colByHandle.get("test-collection-1")?.id,
            sales_channels: [{ id: defaultSalesChannel.id }],
            options: [{ title: "Wersja", values: ["Podstawowa", "Rozszerzona"] }],
            variants: [
              { title: "Podstawowa", sku: "TEST-P3-STD", manage_inventory: true, options: { Wersja: "Podstawowa" }, prices: [{ amount: 89.99, currency_code: "pln" }] },
              { title: "Rozszerzona", sku: "TEST-P3-PRO", manage_inventory: true, options: { Wersja: "Rozszerzona" }, prices: [{ amount: 129.99, currency_code: "pln" }] },
            ],
          },
          {
            title: "TEST PRODUCT 4",
            handle: "test-product-4",
            subtitle: "Komponent systemowy",
            description: "TEST DESCRIPTION. Produkt demonstracyjny kategorii 2 z wariantem o niskim stanie magazynowym.",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            thumbnail: "/images/product-4.svg",
            images: [{ url: "/images/product-4.svg" }],
            category_ids: catByHandle.get("test-category-2") ? [catByHandle.get("test-category-2")!.id] : [],
            collection_id: colByHandle.get("test-collection-2")?.id,
            sales_channels: [{ id: defaultSalesChannel.id }],
            options: [{ title: "Rozmiar", values: ["One Size"] }],
            variants: [
              { title: "One Size", sku: "TEST-P4-OS", manage_inventory: true, options: { Rozmiar: "One Size" }, prices: [{ amount: 319, currency_code: "pln" }] },
            ],
          },
          {
            title: "TEST PRODUCT 5",
            handle: "test-product-5",
            subtitle: "Wyposażenie standardowe",
            description: "TEST DESCRIPTION. Produkt demonstracyjny kategorii 3.",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            thumbnail: "/images/product-1.svg",
            images: [{ url: "/images/product-1.svg" }],
            category_ids: catByHandle.get("test-category-3") ? [catByHandle.get("test-category-3")!.id] : [],
            collection_id: colByHandle.get("test-collection-2")?.id,
            sales_channels: [{ id: defaultSalesChannel.id }],
            options: [{ title: "Kolor", values: ["Biały", "Czarny"] }],
            variants: [
              { title: "Biały", sku: "TEST-P5-WHT", manage_inventory: true, options: { Kolor: "Biały" }, prices: [{ amount: 449, currency_code: "pln" }] },
              { title: "Czarny", sku: "TEST-P5-BLK", manage_inventory: true, options: { Kolor: "Czarny" }, prices: [{ amount: 449, currency_code: "pln" }] },
            ],
          },
          {
            title: "TEST PRODUCT 6",
            handle: "test-product-6",
            subtitle: "Zestaw testowy",
            description: "TEST DESCRIPTION. Produkt demonstracyjny kategorii 3 z obsługą płatności i dostaw.",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            thumbnail: "/images/product-3.svg",
            images: [{ url: "/images/product-3.svg" }],
            category_ids: catByHandle.get("test-category-3") ? [catByHandle.get("test-category-3")!.id] : [],
            collection_id: colByHandle.get("test-collection-2")?.id,
            sales_channels: [{ id: defaultSalesChannel.id }],
            options: [{ title: "Edycja", values: ["Standard"] }],
            variants: [
              { title: "Standard", sku: "TEST-P6-STD", manage_inventory: true, options: { Edycja: "Standard" }, prices: [{ amount: 199, currency_code: "pln" }] },
            ],
          },
        ],
      },
    })
    logger.info("[Seed] Utworzono 6 produktów demonstracyjnych (PLN)")

    // 10. Inventory Levels for seeded items
    const { data: inventoryItems } = await query.graph({
      entity: "inventory_item",
      fields: ["id", "sku"],
    })

    if (inventoryItems.length > 0) {
      const levels = inventoryItems.map((item: { id: string; sku?: string }) => ({
        inventory_item_id: item.id,
        location_id: stockLocation.id,
        stocked_quantity: item.sku === "TEST-P4-OS" ? 5 : 40,
      }))

      await createInventoryLevelsWorkflow(container).run({
        input: {
          inventory_levels: levels,
        },
      })
      logger.info(`[Seed] Zapisano stany magazynowe dla ${levels.length} pozycji SKU`)
    }
  } else {
    logger.info(`[Seed] Produkty demonstracyjne już istnieją (${existingProducts.length}) — pominięto tworzenie`)
  }

  // 11. Sample Promotion Code (TEST10)
  const existingPromotions = await promotionModuleService.listPromotions({ code: ["TEST10"] })
  if (existingPromotions.length === 0) {
    await createPromotionsWorkflow(container).run({
      input: {
        promotionsData: [
          {
            code: "TEST10",
            type: "standard",
            status: "active",
            is_automatic: false,
            application_method: {
              type: "percentage",
              value: 10,
              target_type: "items",
              allocation: "each",
              max_quantity: 100,
            },
          },
        ],
      },
    })
    logger.info("[Seed] Utworzono kod rabatowy: TEST10 (-10%)")
  }

  // 12. Publishable API Key linked to Default Sales Channel
  const existingKeys = await apiKeyModuleService.listApiKeys({
    title: "Storefront Publishable Key",
  })
  let publishableKey = existingKeys[0]

  if (!publishableKey) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [
          {
            title: "Storefront Publishable Key",
            type: "publishable",
            created_by: "seed_script",
          },
        ],
      },
    })
    publishableKey = result[0]

    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: {
        id: publishableKey.id,
        add: [defaultSalesChannel.id],
      },
    })
    logger.info(`[Seed] Utworzono Publishable API Key: ${publishableKey.token}`)
  } else {
    logger.info(`[Seed] Istniejący Publishable API Key: ${publishableKey.token}`)
  }

  logger.info("=== [ECOMMERCE-STARTER] Seed zakończony pomyślnie ===")
  logger.info(`Skopiuj token do .env -> NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${publishableKey.token}`)
}
