import test from "node:test"
import assert from "node:assert/strict"
import { formatPrice, sanitizeImageUrl } from "../../src/lib/format"
import {
  buildCatalogQueryString,
  getProductLowestPrice,
  getVariantStockLabel,
  resolveVariantByOptions,
  sortProducts,
} from "../../src/modules/products/utils"
import type { StoreProduct } from "../../src/modules/products/types"
import { validateCheckoutContact } from "../../src/modules/checkout/validation"

const SAMPLE_PRODUCTS: StoreProduct[] = [
  {
    id: "prod_1",
    title: "TEST PRODUCT B",
    handle: "test-product-b",
    created_at: "2026-01-01T10:00:00Z",
    variants: [
      {
        id: "var_b1",
        title: "S",
        manage_inventory: true,
        inventory_quantity: 12,
        calculated_price: { calculated_amount: 249, currency_code: "pln" },
        options: [{ option: { id: "opt_size", title: "Rozmiar" }, value: "S" }],
      },
      {
        id: "var_b2",
        title: "M",
        manage_inventory: true,
        inventory_quantity: 0,
        calculated_price: { calculated_amount: 299, currency_code: "pln" },
        options: [{ option: { id: "opt_size", title: "Rozmiar" }, value: "M" }],
      },
    ],
  },
  {
    id: "prod_2",
    title: "TEST PRODUCT A",
    handle: "test-product-a",
    created_at: "2026-02-01T10:00:00Z",
    variants: [
      {
        id: "var_a1",
        title: "Standard",
        manage_inventory: true,
        inventory_quantity: 3,
        calculated_price: { calculated_amount: 99.5, currency_code: "pln" },
      },
    ],
  },
]

test("formatPrice formats PLN currency cleanly", () => {
  const formatted = formatPrice(149.99, "pln", "pl-PL")
  assert.match(formatted, /149,99/)
  assert.match(formatted, /zł|PLN/)
})

test("sanitizeImageUrl blocks javascript: scheme", () => {
  assert.equal(sanitizeImageUrl("javascript:alert(1)"), "/images/product-1.svg")
  assert.equal(sanitizeImageUrl("/images/product-2.svg"), "/images/product-2.svg")
})

test("getProductLowestPrice returns lowest variant price", () => {
  const lowest = getProductLowestPrice(SAMPLE_PRODUCTS[0])
  assert.equal(lowest.amount, 249)
  assert.equal(lowest.currencyCode, "pln")
})

test("resolveVariantByOptions finds matching variant", () => {
  const matched = resolveVariantByOptions(SAMPLE_PRODUCTS[0], { Rozmiar: "M" })
  assert.equal(matched?.id, "var_b2")
})

test("getVariantStockLabel reports out-of-stock, low stock, and in-stock accurately", () => {
  assert.equal(getVariantStockLabel(SAMPLE_PRODUCTS[0].variants?.[1]).available, false)
  assert.match(getVariantStockLabel(SAMPLE_PRODUCTS[1].variants?.[0]).label, /Ostatnie 3/)
  assert.equal(getVariantStockLabel(SAMPLE_PRODUCTS[0].variants?.[0]).maxQuantity, 12)
})

test("sortProducts sorts by price ascending and title ascending", () => {
  const byPrice = sortProducts(SAMPLE_PRODUCTS, "price_asc")
  assert.equal(byPrice[0].id, "prod_2")

  const byTitle = sortProducts(SAMPLE_PRODUCTS, "title_asc")
  assert.equal(byTitle[0].id, "prod_2")
})

test("buildCatalogQueryString omits defaults and serializes filters", () => {
  assert.equal(
    buildCatalogQueryString({ q: "kurtka", categoryHandle: "odziez", sort: "price_asc", page: 2 }),
    "?q=kurtka&kategoria=odziez&sort=price_asc&strona=2"
  )
  assert.equal(buildCatalogQueryString({ sort: "newest", page: 1 }), "")
})

test("validateCheckoutContact enforces Polish postal code format XX-XXX", () => {
  const invalid = validateCheckoutContact({
    email: "klient@example.com",
    same_as_billing: true,
    shipping_address: {
      first_name: "Jan",
      last_name: "Kowalski",
      address_1: "ul. Prosta 10",
      postal_code: "00001",
      city: "Warszawa",
      country_code: "pl",
      phone: "500600700",
    },
  })
  assert.equal(invalid.valid, false)
  assert.ok(invalid.fieldErrors["shipping_address.postal_code"])

  const valid = validateCheckoutContact({
    email: "klient@example.com",
    same_as_billing: true,
    shipping_address: {
      first_name: "Jan",
      last_name: "Kowalski",
      address_1: "ul. Prosta 10",
      postal_code: "00-001",
      city: "Warszawa",
      country_code: "pl",
      phone: "500600700",
    },
  })
  assert.equal(valid.valid, true)
})
