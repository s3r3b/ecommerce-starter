"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useAccount, useCart } from "@/components/providers/StorefrontProviders"
import {
  addCustomerAddress,
  confirmPasswordReset,
  deleteCustomerAddress,
  listCustomerOrders,
  requestPasswordReset,
  updateCustomerProfile,
  type StoreCustomer,
} from "@/modules/account/api"
import type { StoreOrder } from "@/modules/cart/types"
import { formatDatePL, formatPrice } from "@/lib/format"
import { AddressSchema } from "@/modules/checkout/validation"
import { BackendStatusNotice } from "@/components/common/BackendStatusNotice"
import { getMedusaBackendUrl } from "@/lib/medusa-client"

function AuthenticatedAccountPanel({
  customer,
  onLogout,
  onRefreshProfile,
  onSetCustomer,
}: {
  customer: StoreCustomer
  onLogout: () => Promise<void>
  onRefreshProfile: () => Promise<void>
  onSetCustomer: (customer: StoreCustomer | null) => void
}) {
  const [orders, setOrders] = useState<StoreOrder[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [profileFirstName, setProfileFirstName] = useState(() => customer.first_name || "")
  const [profileLastName, setProfileLastName] = useState(() => customer.last_name || "")
  const [profilePhone, setProfilePhone] = useState(() => customer.phone || "")
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [newAddress1, setNewAddress1] = useState("")
  const [newPostalCode, setNewPostalCode] = useState("")
  const [newCity, setNewCity] = useState("")
  const [newPhone, setNewPhone] = useState("")
  const [addressError, setAddressError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    ;(async () => {
      const res = await listCustomerOrders()
      if (!active) return
      if (res.ok) {
        setOrders(res.data)
      }
      setLoadingOrders(false)
    })()
    return () => {
      active = false
    }
  }, [customer.id])

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMessage(null)
    setProfileError(null)

    const res = await updateCustomerProfile({
      first_name: profileFirstName.trim(),
      last_name: profileLastName.trim(),
      phone: profilePhone.trim(),
    })

    if (!res.ok) {
      setProfileError(res.message)
      return
    }
    onSetCustomer(res.data)
    setProfileMessage("Dane profilu zostały zaktualizowane.")
  }

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddressError(null)

    const parsed = AddressSchema.safeParse({
      first_name: customer.first_name || "Klient",
      last_name: customer.last_name || "Sklepu",
      address_1: newAddress1,
      postal_code: newPostalCode,
      city: newCity,
      country_code: "pl",
      phone: newPhone || customer.phone || "000000000",
    })

    if (!parsed.success) {
      setAddressError(parsed.error.issues[0]?.message || "Nieprawidłowe dane adresu.")
      return
    }

    const res = await addCustomerAddress(parsed.data)
    if (!res.ok) {
      setAddressError(res.message)
      return
    }
    onSetCustomer(res.data)
    setNewAddress1("")
    setNewPostalCode("")
    setNewCity("")
    setNewPhone("")
  }

  const handleDeleteAddress = async (addressId: string) => {
    const res = await deleteCustomerAddress(addressId)
    if (res.ok) {
      await onRefreshProfile()
    }
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <h2 className="text-xl font-semibold text-neutral-950">
            {customer.first_name} {customer.last_name}
          </h2>
          <p className="text-sm text-neutral-600">{customer.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void onLogout()}
          className="h-10 px-5 text-xs font-medium border border-neutral-300 hover:border-neutral-950 rounded transition-colors self-start"
        >
          Wyloguj się
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile */}
        <section className="lg:col-span-5 border border-neutral-200 bg-white p-6 space-y-4">
          <h3 className="text-base font-semibold text-neutral-950">Profil użytkownika</h3>
          <form onSubmit={handleUpdateProfile} className="space-y-3">
            <div>
              <label htmlFor="profile-fn" className="block text-xs font-medium text-neutral-700 mb-1">
                Imię
              </label>
              <input
                id="profile-fn"
                value={profileFirstName}
                onChange={(e) => setProfileFirstName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded"
              />
            </div>
            <div>
              <label htmlFor="profile-ln" className="block text-xs font-medium text-neutral-700 mb-1">
                Nazwisko
              </label>
              <input
                id="profile-ln"
                value={profileLastName}
                onChange={(e) => setProfileLastName(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="block text-xs font-medium text-neutral-700 mb-1">
                Telefon
              </label>
              <input
                id="profile-phone"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded"
              />
            </div>
            {profileError && (
              <p className="text-xs text-red-700" role="alert">
                {profileError}
              </p>
            )}
            {profileMessage && (
              <p className="text-xs text-neutral-700" role="status">
                {profileMessage}
              </p>
            )}
            <button
              type="submit"
              className="h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded"
            >
              Zapisz profil
            </button>
          </form>
        </section>

        {/* Addresses */}
        <section id="adresy" className="lg:col-span-7 border border-neutral-200 bg-white p-6 space-y-5">
          <h3 className="text-base font-semibold text-neutral-950">Zapisane adresy</h3>

          {(customer.addresses || []).length === 0 ? (
            <p className="text-sm text-neutral-500">Brak zapisanych adresów.</p>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(customer.addresses || []).map((addr) => (
                <li key={addr.id} className="p-4 border border-neutral-200 rounded text-sm space-y-1">
                  <p className="font-medium text-neutral-950">{addr.address_1}</p>
                  <p className="text-neutral-600">
                    {addr.postal_code} {addr.city}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    className="text-xs text-neutral-500 hover:text-neutral-950 pt-1"
                  >
                    Usuń adres
                  </button>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleAddAddress} className="pt-4 border-t border-neutral-200 space-y-3">
            <p className="text-xs font-medium text-neutral-800">Dodaj nowy adres</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Ulica i numer"
                value={newAddress1}
                onChange={(e) => setNewAddress1(e.target.value)}
                aria-label="Ulica i numer"
                className="sm:col-span-2 h-10 px-3 text-sm border border-neutral-300 rounded"
              />
              <input
                placeholder="Kod pocztowy (00-001)"
                value={newPostalCode}
                onChange={(e) => setNewPostalCode(e.target.value)}
                aria-label="Kod pocztowy"
                className="h-10 px-3 text-sm border border-neutral-300 rounded"
              />
              <input
                placeholder="Miejscowość"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                aria-label="Miejscowość"
                className="h-10 px-3 text-sm border border-neutral-300 rounded"
              />
              <input
                placeholder="Telefon kontaktowy"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                aria-label="Telefon"
                className="sm:col-span-2 h-10 px-3 text-sm border border-neutral-300 rounded"
              />
            </div>
            {addressError && (
              <p className="text-xs text-red-700" role="alert">
                {addressError}
              </p>
            )}
            <button
              type="submit"
              className="h-10 px-5 text-xs font-medium border border-neutral-950 text-neutral-950 hover:bg-neutral-950 hover:text-white rounded"
            >
              Dodaj adres
            </button>
          </form>
        </section>
      </div>

      {/* Order History */}
      <section id="zamowienia" className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="text-base font-semibold text-neutral-950">Historia zamówień</h3>
        {loadingOrders ? (
          <p className="text-sm text-neutral-600">Pobieranie zamówień...</p>
        ) : orders.length === 0 ? (
          <p className="text-sm text-neutral-500">Nie złożono jeszcze żadnych zamówień.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                  <th className="py-2.5 pr-4 font-medium">Numer</th>
                  <th className="py-2.5 pr-4 font-medium">Data</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 pr-4 font-medium">Kwota</th>
                  <th className="py-2.5 font-medium text-right">Szczegóły</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-4 font-mono tabular-nums">
                      #{order.display_id ?? order.id.slice(-6)}
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">{formatDatePL(order.created_at)}</td>
                    <td className="py-3 pr-4 text-neutral-700">{order.status || "Złożone"}</td>
                    <td className="py-3 pr-4 font-medium tabular-nums">
                      {formatPrice(order.total, order.currency_code)}
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        href={`/zamowienie/${order.id}`}
                        className="text-xs font-medium text-neutral-950 hover:underline"
                      >
                        Zobacz →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export function AccountClient() {
  const searchParams = useSearchParams()
  const resetTokenFromUrl = searchParams.get("reset_token") || ""
  const emailFromUrl = searchParams.get("email") || ""

  const { backendReachable, error: backendError } = useCart()
  const {
    customer,
    isSessionLoading,
    isAuthenticating,
    authError,
    login,
    register,
    logout,
    refreshProfile,
    setCustomer,
  } = useAccount()

  const [mode, setMode] = useState<"login" | "register" | "forgot" | "reset">(() =>
    resetTokenFromUrl ? "reset" : "login"
  )
  const [email, setEmail] = useState(() => emailFromUrl)
  const [password, setPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [resetToken, setResetToken] = useState(() => resetTokenFromUrl)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [formError, setFormError] = useState<string | null>(null)
  const [formStatus, setFormStatus] = useState<string | null>(null)
  const [resetPending, setResetPending] = useState(false)

  if (!backendReachable) {
    return (
      <BackendStatusNotice
        message={backendError || "Panel klienta wymaga aktywnego backendu Medusa v2."}
        backendUrl={getMedusaBackendUrl()}
      />
    )
  }

  if (isSessionLoading) {
    return <p className="text-sm text-neutral-600 py-8">Sprawdzanie aktywnej sesji klienta...</p>
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFormStatus(null)

    if (mode === "forgot") {
      if (!email.trim() || !email.includes("@")) {
        setFormError("Podaj poprawny adres e-mail.")
        return
      }
      setResetPending(true)
      const res = await requestPasswordReset(email)
      setResetPending(false)
      if (!res.ok) {
        setFormError(res.message)
        return
      }
      setFormStatus(res.data.message)
      return
    }

    if (mode === "reset") {
      if (!resetToken.trim()) {
        setFormError("Brak tokenu resetowania hasła.")
        return
      }
      if (newPassword.length < 6) {
        setFormError("Nowe hasło musi mieć minimum 6 znaków.")
        return
      }
      setResetPending(true)
      const res = await confirmPasswordReset({
        token: resetToken,
        password: newPassword,
      })
      setResetPending(false)
      if (!res.ok) {
        setFormError(res.message)
        return
      }
      setFormStatus(res.data.message)
      setNewPassword("")
      setMode("login")
      return
    }

    if (!email.trim() || !email.includes("@")) {
      setFormError("Podaj poprawny adres e-mail.")
      return
    }
    if (password.length < 6) {
      setFormError("Hasło musi mieć minimum 6 znaków.")
      return
    }

    if (mode === "login") {
      await login(email, password)
    } else {
      if (!firstName.trim() || !lastName.trim()) {
        setFormError("Podaj imię i nazwisko.")
        return
      }
      await register({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
      })
    }
  }

  if (!customer) {
    return (
      <div className="max-w-md mx-auto border border-neutral-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex border border-neutral-200 rounded p-1 bg-neutral-100">
          <button
            type="button"
            onClick={() => {
              setMode("login")
              setFormError(null)
              setFormStatus(null)
            }}
            className={`flex-1 py-2 text-xs font-medium rounded transition-colors ${
              mode === "login" ? "bg-white text-neutral-950 shadow-sm" : "text-neutral-600"
            }`}
          >
            Logowanie
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register")
              setFormError(null)
              setFormStatus(null)
            }}
            className={`flex-1 py-2 text-xs font-medium rounded transition-colors ${
              mode === "register" ? "bg-white text-neutral-950 shadow-sm" : "text-neutral-600"
            }`}
          >
            Rejestracja
          </button>
        </div>

        <form onSubmit={handleAuthSubmit} className="space-y-4" noValidate>
          {mode === "register" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-first-name" className="block text-xs font-medium text-neutral-700 mb-1">
                  Imię
                </label>
                <input
                  id="auth-first-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div>
                <label htmlFor="auth-last-name" className="block text-xs font-medium text-neutral-700 mb-1">
                  Nazwisko
                </label>
                <input
                  id="auth-last-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                />
              </div>
            </div>
          )}

          {mode !== "reset" && (
            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-neutral-700 mb-1">
                Adres e-mail
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
            </div>
          )}

          {(mode === "login" || mode === "register") && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-neutral-700 mb-1">
                Hasło
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
            </div>
          )}

          {mode === "reset" && (
            <>
              <div>
                <label htmlFor="auth-reset-token" className="block text-xs font-medium text-neutral-700 mb-1">
                  Token resetu hasła
                </label>
                <input
                  id="auth-reset-token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                />
              </div>
              <div>
                <label htmlFor="auth-new-password" className="block text-xs font-medium text-neutral-700 mb-1">
                  Nowe hasło
                </label>
                <input
                  id="auth-new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                />
              </div>
            </>
          )}

          {(formError || authError) && (
            <p className="text-xs text-red-700" role="alert">
              {formError || authError}
            </p>
          )}

          {formStatus && (
            <p className="text-xs text-neutral-700 bg-neutral-50 border border-neutral-200 p-3 rounded" role="status">
              {formStatus}
            </p>
          )}

          <button
            type="submit"
            disabled={isAuthenticating || resetPending}
            className="w-full h-11 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors"
          >
            {isAuthenticating || resetPending
              ? "Przetwarzanie..."
              : mode === "login"
                ? "Zaloguj się"
                : mode === "register"
                  ? "Utwórz konto"
                  : mode === "forgot"
                    ? "Wyślij link resetujący"
                    : "Zapisz nowe hasło"}
          </button>

          <div className="pt-1 flex items-center justify-between text-xs text-neutral-600">
            {mode === "login" ? (
              <button
                type="button"
                onClick={() => {
                  setMode("forgot")
                  setFormError(null)
                  setFormStatus(null)
                }}
                className="hover:text-neutral-950 underline underline-offset-4"
              >
                Zapomniałeś hasła?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode("login")
                  setFormError(null)
                  setFormStatus(null)
                }}
                className="hover:text-neutral-950 underline underline-offset-4"
              >
                Wróć do logowania
              </button>
            )}
          </div>
        </form>
      </div>
    )
  }

  return (
    <AuthenticatedAccountPanel
      key={customer.id}
      customer={customer}
      onLogout={logout}
      onRefreshProfile={refreshProfile}
      onSetCustomer={setCustomer}
    />
  )
}
