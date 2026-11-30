import test from "node:test"
import assert from "node:assert/strict"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { ProductCard } from "../../src/components/products/ProductCard"
import { BackendStatusNotice } from "../../src/components/common/BackendStatusNotice"

test("ProductCard renders product title, category metadata, and formatted PLN price", () => {
  const html = renderToStaticMarkup(
    React.createElement(ProductCard, {
      product: {
        id: "prod_test",
        title: "TEST PRODUCT 1",
        handle: "test-product-1",
        thumbnail: "/images/product-1.svg",
        categories: [{ id: "cat_1", name: "TEST CATEGORY 1", handle: "test-category-1" }],
        variants: [
          {
            id: "var_1",
            title: "S",
            calculated_price: { calculated_amount: 149, currency_code: "pln" },
          },
        ],
      },
    })
  )

  assert.match(html, /TEST PRODUCT 1/)
  assert.match(html, /TEST CATEGORY 1/)
  assert.match(html, /149,00/)
  assert.match(html, /href="\/produkty\/test-product-1"/)
})

test("BackendStatusNotice displays honest backend connection instructions", () => {
  const html = renderToStaticMarkup(
    React.createElement(BackendStatusNotice, {
      message: "Backend Medusa v2 jest niedostępny.",
      backendUrl: "http://localhost:9000",
    })
  )

  assert.match(html, /Backend Medusa v2 jest niedostępny/)
  assert.match(html, /http:\/\/localhost:9000/)
  assert.match(html, /docker compose up -d --build/)
})
