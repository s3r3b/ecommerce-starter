"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAccount, useCart } from "@/components/providers/StorefrontProviders"
import {
  addShippingMethodToCart,
  completeCartOrder,
  updateCartDetails,
} from "@/modules/cart/api"
import {
  getShippingOptionPrice,
  listShippingOptionsForCart,
  type StoreShippingOption,
} from "@/modules/shipping/api"
import {
  initiateCartPaymentSession,
  listPaymentProviders,
  type PaymentProviderDescriptor,
} from "@/modules/payment/api"
import { validateCheckoutContact, type AddressFormValues } from "@/modules/checkout/validation"
import { formatPrice } from "@/lib/format"
import { StripePaymentForm } from "./StripePaymentForm"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"
import { getMedusaBackendUrl } from "@/lib/medusa-client"
import { storefrontConfig } from "@/config"

const EMPTY_ADDRESS: AddressFormValues = {
  first_name: "",
  last_name: "",
  address_1: "",
  address_2: "",
  postal_code: "",
  city: "",
  country_code: "pl",
  phone: "",
  company: "",
}

export function CheckoutClient() {
  const router = useRouter()
  const { customer } = useAccount()
  const {
    cart,
    region,
    isLoading,
    backendReachable,
    error: cartError,
    setCartState,
    refreshCart,
    clearCartAfterOrder,
  } = useCart()

  const [email, setEmail] = useState(() => cart?.email || customer?.email || "")
  const [shippingAddress, setShippingAddress] = useState<AddressFormValues>(() =>
    cart?.shipping_address?.address_1
      ? {
          first_name: cart.shipping_address.first_name || "",
          last_name: cart.shipping_address.last_name || "",
          address_1: cart.shipping_address.address_1 || "",
          address_2: cart.shipping_address.address_2 || "",
          postal_code: cart.shipping_address.postal_code || "",
          city: cart.shipping_address.city || "",
          country_code: cart.shipping_address.country_code || "pl",
          phone: cart.shipping_address.phone || "",
          company: cart.shipping_address.company || "",
        }
      : EMPTY_ADDRESS
  )
  const [sameAsBilling, setSameAsBilling] = useState(true)
  const [billingAddress, setBillingAddress] = useState<AddressFormValues>(EMPTY_ADDRESS)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [stepMessage, setStepMessage] = useState<string | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  const [shippingOptions, setShippingOptions] = useState<StoreShippingOption[]>([])
  const [selectedShippingId, setSelectedShippingId] = useState<string>(
    () => cart?.shipping_methods?.[0]?.shipping_option_id || ""
  )
  const [paymentProviders, setPaymentProviders] = useState<PaymentProviderDescriptor[]>([])
  const [selectedProviderId, setSelectedProviderId] = useState<string>("")
  const [clientSecret, setClientSecret] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [addressSaved, setAddressSaved] = useState(() =>
    Boolean(cart?.shipping_address?.address_1)
  )

  useEffect(() => {
    if (!cart?.id) return
    void (async () => {
      const optionsRes = await listShippingOptionsForCart(cart.id)
      if (optionsRes.ok) {
        setShippingOptions(optionsRes.data)
        const existingMethod = cart.shipping_methods?.[0]?.shipping_option_id
        if (existingMethod) setSelectedShippingId(existingMethod)
      }
    })()
  }, [cart?.id, cart?.shipping_methods])

  useEffect(() => {
    const regionId = cart?.region_id || region?.id
    if (!regionId) return
    void (async () => {
      const providersRes = await listPaymentProviders(regionId)
      if (providersRes.ok) {
        setPaymentProviders(providersRes.data)
      }
    })()
  }, [cart?.region_id, region?.id])

  if (!backendReachable) {
    return (
      <BackendStatusNotice
        message={cartError || "Checkout wymaga aktywnego połączenia z backendem Medusa v2."}
        backendUrl={getMedusaBackendUrl()}
      />
    )
  }

  if (isLoading) {
    return <p className="text-sm text-neutral-600 py-10">Przygotowywanie procesu zamówienia...</p>
  }

  if (!cart || (cart.items || []).length === 0) {
    return (
      <div className="border border-neutral-200 bg-neutral-50 p-10 text-center space-y-4">
        <h2 className="text-lg font-medium text-neutral-950">Brak produktów w koszyku</h2>
        <p className="text-sm text-neutral-600">Dodaj produkty do koszyka przed rozpoczęciem checkoutu.</p>
        <Link
          href="/produkty"
          className="inline-flex items-center justify-center h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors"
        >
          Przejdź do katalogu
        </Link>
      </div>
    )
  }

  const currency = cart.currency_code || "pln"

  const handleSaveAddresses = async (e: React.FormEvent) => {
    e.preventDefault()
    setCheckoutError(null)
    setStepMessage(null)

    const validation = validateCheckoutContact({
      email,
      shipping_address: shippingAddress,
      same_as_billing: sameAsBilling,
      billing_address: sameAsBilling ? shippingAddress : billingAddress,
    })

    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors)
      return
    }
    setFieldErrors({})
    setIsSubmitting(true)

    const updateRes = await updateCartDetails(cart.id, {
      email: email.trim(),
      shipping_address: shippingAddress,
      billing_address: sameAsBilling ? shippingAddress : billingAddress,
    })

    if (!updateRes.ok) {
      setIsSubmitting(false)
      setCheckoutError(updateRes.message)
      return
    }

    setCartState(updateRes.data)
    setAddressSaved(true)

    const opts = await listShippingOptionsForCart(cart.id)
    if (opts.ok) setShippingOptions(opts.data)

    setIsSubmitting(false)
    setStepMessage("Dane kontaktowe i adresowe zostały zapisane.")
  }

  const handleSelectShipping = async (optionId: string) => {
    setSelectedShippingId(optionId)
    setCheckoutError(null)
    setStepMessage(null)

    const hadActivePayment = Boolean(selectedProviderId || clientSecret)
    setSelectedProviderId("")
    setClientSecret(null)
    setIsSubmitting(true)

    const res = await addShippingMethodToCart(cart.id, optionId)
    setIsSubmitting(false)
    if (!res.ok) {
      setCheckoutError(res.message)
      return
    }
    setCartState(res.data)
    if (hadActivePayment) {
      setStepMessage(
        "Zmieniono metodę dostawy. Wybierz ponownie metodę płatności, aby zaktualizować kwotę."
      )
    }
  }

  const handleInitPayment = async (providerId: string) => {
    setSelectedProviderId(providerId)
    setCheckoutError(null)
    setStepMessage(null)
    setClientSecret(null)
    setIsSubmitting(true)

    const sessionRes = await initiateCartPaymentSession(cart, providerId)
    setIsSubmitting(false)

    if (!sessionRes.ok) {
      setCheckoutError(sessionRes.message)
      return
    }

    const activeSession = sessionRes.data.payment_sessions?.find(
      (s) => s.provider_id === providerId
    )
    const secret =
      typeof activeSession?.data?.client_secret === "string"
        ? activeSession.data.client_secret
        : null

    setClientSecret(secret)
    await refreshCart()
  }

  const handleCompleteOrder = async () => {
    setCheckoutError(null)
    setIsSubmitting(true)

    const res = await completeCartOrder(cart.id)
    setIsSubmitting(false)

    if (!res.ok) {
      setCheckoutError(res.message)
      return
    }

    if (!res.data.completed) {
      setCartState(res.data.cart)
      setCheckoutError(
        res.data.errorMessage ||
          "Nie udało się sfinalizować zamówienia. Zweryfikuj płatność i spróbuj ponownie."
      )
      return
    }

    clearCartAfterOrder()
    router.push(`/zamowienie/${res.data.order.id}`)
  }

  const renderAddressFields = (
    prefix: "shipping_address" | "billing_address",
    values: AddressFormValues,
    onChange: (next: AddressFormValues) => void
  ) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor={`${prefix}-first_name`} className="block text-xs font-medium text-neutral-700 mb-1">
          Imię *
        </label>
        <input
          id={`${prefix}-first_name`}
          value={values.first_name}
          onChange={(e) => onChange({ ...values, first_name: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
        {fieldErrors[`${prefix}.first_name`] && (
          <p className="text-xs text-red-700 mt-1">{fieldErrors[`${prefix}.first_name`]}</p>
        )}
      </div>

      <div>
        <label htmlFor={`${prefix}-last_name`} className="block text-xs font-medium text-neutral-700 mb-1">
          Nazwisko *
        </label>
        <input
          id={`${prefix}-last_name`}
          value={values.last_name}
          onChange={(e) => onChange({ ...values, last_name: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
        {fieldErrors[`${prefix}.last_name`] && (
          <p className="text-xs text-red-700 mt-1">{fieldErrors[`${prefix}.last_name`]}</p>
        )}
      </div>

      <div className="sm:col-span-2">
        <label htmlFor={`${prefix}-address_1`} className="block text-xs font-medium text-neutral-700 mb-1">
          Ulica i numer *
        </label>
        <input
          id={`${prefix}-address_1`}
          value={values.address_1}
          onChange={(e) => onChange({ ...values, address_1: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
        {fieldErrors[`${prefix}.address_1`] && (
          <p className="text-xs text-red-700 mt-1">{fieldErrors[`${prefix}.address_1`]}</p>
        )}
      </div>

      <div>
        <label htmlFor={`${prefix}-postal_code`} className="block text-xs font-medium text-neutral-700 mb-1">
          Kod pocztowy (XX-XXX) *
        </label>
        <input
          id={`${prefix}-postal_code`}
          placeholder="00-001"
          value={values.postal_code}
          onChange={(e) => onChange({ ...values, postal_code: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
        {fieldErrors[`${prefix}.postal_code`] && (
          <p className="text-xs text-red-700 mt-1">{fieldErrors[`${prefix}.postal_code`]}</p>
        )}
      </div>

      <div>
        <label htmlFor={`${prefix}-city`} className="block text-xs font-medium text-neutral-700 mb-1">
          Miejscowość *
        </label>
        <input
          id={`${prefix}-city`}
          value={values.city}
          onChange={(e) => onChange({ ...values, city: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
        {fieldErrors[`${prefix}.city`] && (
          <p className="text-xs text-red-700 mt-1">{fieldErrors[`${prefix}.city`]}</p>
        )}
      </div>

      <div>
        <label htmlFor={`${prefix}-phone`} className="block text-xs font-medium text-neutral-700 mb-1">
          Telefon *
        </label>
        <input
          id={`${prefix}-phone`}
          value={values.phone}
          onChange={(e) => onChange({ ...values, phone: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
        {fieldErrors[`${prefix}.phone`] && (
          <p className="text-xs text-red-700 mt-1">{fieldErrors[`${prefix}.phone`]}</p>
        )}
      </div>

      <div>
        <label htmlFor={`${prefix}-company`} className="block text-xs font-medium text-neutral-700 mb-1">
          Firma (opcjonalnie)
        </label>
        <input
          id={`${prefix}-company`}
          value={values.company || ""}
          onChange={(e) => onChange({ ...values, company: e.target.value })}
          className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
        />
      </div>
    </div>
  )

  const selectedProvider = paymentProviders.find((p) => p.id === selectedProviderId)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-8 space-y-8">
        {checkoutError && (
          <div className="p-4 border border-red-300 bg-red-50 text-sm text-red-800 rounded" role="alert">
            {checkoutError}
          </div>
        )}
        {stepMessage && (
          <div className="p-4 border border-neutral-300 bg-neutral-50 text-sm text-neutral-800 rounded" role="status">
            {stepMessage}
          </div>
        )}

        {/* Step 1: Contact & Address */}
        <form onSubmit={handleSaveAddresses} className="border border-neutral-200 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-neutral-950">01. Dane klienta i adres dostawy</h2>

          <div>
            <label htmlFor="checkout-email" className="block text-xs font-medium text-neutral-700 mb-1">
              Adres e-mail *
            </label>
            <input
              id="checkout-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="klient@example.com"
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
            />
            {fieldErrors["email"] && (
              <p className="text-xs text-red-700 mt-1">{fieldErrors["email"]}</p>
            )}
          </div>

          {renderAddressFields("shipping_address", shippingAddress, setShippingAddress)}

          {storefrontConfig.features.commerce.enableBillingAddressToggle && (
            <label className="flex items-center gap-2 text-sm text-neutral-700 pt-2">
              <input
                type="checkbox"
                checked={sameAsBilling}
                onChange={(e) => setSameAsBilling(e.target.checked)}
                className="w-4 h-4 accent-neutral-950"
              />
              Adres rozliczeniowy taki sam jak adres dostawy
            </label>
          )}

          {!sameAsBilling && (
            <div className="pt-4 border-t border-neutral-200 space-y-4">
              <h3 className="text-sm font-medium text-neutral-950">Adres rozliczeniowy</h3>
              {renderAddressFields("billing_address", billingAddress, setBillingAddress)}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-10 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors"
          >
            {isSubmitting ? "Zapisywanie..." : "Zapisz dane i przejdź do dostawy"}
          </button>
        </form>

        {/* Step 2: Shipping Method */}
        <section className="border border-neutral-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-neutral-950">02. Metoda dostawy</h2>
          {!addressSaved ? (
            <p className="text-sm text-neutral-500">
              Zapisz najpierw adres dostawy powyżej, aby pobrać dostępne metody z Medusy.
            </p>
          ) : shippingOptions.length === 0 ? (
            <p className="text-sm text-neutral-600">
              Brak skonfigurowanych metod dostawy dla wybranego regionu.
            </p>
          ) : (
            <div className="space-y-2.5">
              {shippingOptions.map((option) => {
                const price = getShippingOptionPrice(option)
                const checked = selectedShippingId === option.id
                return (
                  <label
                    key={option.id}
                    className={`flex items-center justify-between gap-4 p-4 border rounded cursor-pointer transition-colors ${
                      checked ? "border-neutral-950 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping_option"
                        checked={checked}
                        onChange={() => void handleSelectShipping(option.id)}
                        className="accent-neutral-950"
                      />
                      <span>
                        <span className="block text-sm font-medium text-neutral-950">{option.name}</span>
                        {option.type?.description && (
                          <span className="block text-xs text-neutral-500">{option.type.description}</span>
                        )}
                      </span>
                    </span>
                    <span className="text-sm font-semibold text-neutral-950 tabular-nums">
                      {formatPrice(price, currency)}
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        </section>

        {/* Step 3: Payment */}
        <section className="border border-neutral-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-neutral-950">03. Płatność</h2>

          {paymentProviders.length === 0 ? (
            <p className="text-sm text-neutral-600">
              Brak aktywnych dostawców płatności dla bieżącego regionu w Medusie.
            </p>
          ) : (
            <div className="space-y-2.5">
              {paymentProviders.map((provider) => {
                const checked = selectedProviderId === provider.id
                return (
                  <label
                    key={provider.id}
                    className={`flex items-start gap-3 p-4 border rounded cursor-pointer transition-colors ${
                      checked ? "border-neutral-950 bg-neutral-50" : "border-neutral-200 hover:border-neutral-400"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_provider"
                      checked={checked}
                      onChange={() => void handleInitPayment(provider.id)}
                      className="mt-1 accent-neutral-950"
                    />
                    <span>
                      <span className="block text-sm font-medium text-neutral-950">
                        {provider.label}
                      </span>
                      <span className="block text-xs text-neutral-500">{provider.description}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          )}

          {selectedProvider?.isStripe && clientSecret && (
            <div className="pt-2">
              <StripePaymentForm
                clientSecret={clientSecret}
                onConfirmed={handleCompleteOrder}
                onError={(msg) => setCheckoutError(msg)}
                submittingOrder={isSubmitting}
              />
            </div>
          )}

          {selectedProvider && !selectedProvider.isStripe && (
            <div className="pt-2">
              <button
                type="button"
                disabled={isSubmitting || !selectedShippingId}
                onClick={() => void handleCompleteOrder()}
                data-testid="place-order-button"
                className="w-full h-11 px-6 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 rounded transition-colors"
              >
                {isSubmitting ? "Składanie zamówienia..." : "Potwierdź i złóż zamówienie"}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Order Summary Sidebar */}
      <aside className="lg:col-span-4 border border-neutral-200 bg-neutral-50 p-6 space-y-4 lg:sticky lg:top-24">
        <h2 className="text-base font-semibold text-neutral-950">Podsumowanie zamówienia</h2>

        <ul className="divide-y divide-neutral-200 text-sm">
          {(cart.items || []).map((item) => (
            <li key={item.id} className="py-2.5 flex justify-between gap-3">
              <span className="text-neutral-700">
                {item.title} × <span className="tabular-nums">{item.quantity}</span>
              </span>
              <span className="font-medium text-neutral-950 tabular-nums">
                {formatPrice(item.total ?? item.unit_price * item.quantity, currency)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="space-y-2 text-sm border-t border-neutral-200 pt-4">
          <div className="flex justify-between">
            <dt className="text-neutral-600">Produkty</dt>
            <dd className="tabular-nums">{formatPrice(cart.subtotal, currency)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-600">Dostawa</dt>
            <dd className="tabular-nums">{formatPrice(cart.shipping_total ?? 0, currency)}</dd>
          </div>
          {typeof cart.tax_total === "number" && (
            <div className="flex justify-between">
              <dt className="text-neutral-600">Podatek (VAT)</dt>
              <dd className="tabular-nums">{formatPrice(cart.tax_total, currency)}</dd>
            </div>
          )}
          <div className="flex justify-between pt-3 border-t border-neutral-200 text-base font-semibold text-neutral-950">
            <dt>Do zapłaty</dt>
            <dd className="tabular-nums">{formatPrice(cart.total, currency)}</dd>
          </div>
        </dl>
      </aside>
    </div>
  )
}
