"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowRight, Eye, EyeOff } from "lucide-react"
import { useAccount, useCart } from "@/components/providers/StorefrontProviders"
import {
  addCustomerAddress,
  confirmEmailVerification,
  confirmPasswordReset,
  deleteCustomerAddress,
  listCustomerOrders,
  requestPasswordReset,
  updateCustomerProfile,
  type StoreCustomer,
} from "@/modules/account/api"
import {
  resolveInitialAuthMode,
  validateAuthSubmission,
  type AuthMode,
} from "@/modules/account/validation"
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
          className="h-10 px-5 text-xs font-medium border border-neutral-300 hover:border-neutral-950 rounded transition-colors self-start whitespace-nowrap shrink-0"
        >
          Wyloguj się
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile */}
        <section className="lg:col-span-5 border border-neutral-200 bg-white p-6 rounded space-y-4">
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
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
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
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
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
                className="w-full h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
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
              className="h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 rounded transition-colors whitespace-nowrap shrink-0"
            >
              Zapisz profil
            </button>
          </form>
        </section>

        {/* Addresses */}
        <section id="adresy" className="lg:col-span-7 border border-neutral-200 bg-white p-6 rounded space-y-5">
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
                className="sm:col-span-2 h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
              <input
                placeholder="Kod pocztowy (00-001)"
                value={newPostalCode}
                onChange={(e) => setNewPostalCode(e.target.value)}
                aria-label="Kod pocztowy"
                className="h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
              <input
                placeholder="Miejscowość"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                aria-label="Miejscowość"
                className="h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
              <input
                placeholder="Telefon kontaktowy"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                aria-label="Telefon"
                className="sm:col-span-2 h-10 px-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
              />
            </div>
            {addressError && (
              <p className="text-xs text-red-700" role="alert">
                {addressError}
              </p>
            )}
            <button
              type="submit"
              className="h-10 px-5 text-xs font-medium border border-neutral-950 text-neutral-950 hover:bg-neutral-950 hover:text-white rounded transition-colors whitespace-nowrap shrink-0"
            >
              Dodaj adres
            </button>
          </form>
        </section>
      </div>

      {/* Order History */}
      <section id="zamowienia" className="border border-neutral-200 bg-white p-6 rounded space-y-4">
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
  const tabFromUrl = searchParams.get("tab") || searchParams.get("mode") || ""
  const verificationTokenFromUrl = searchParams.get("verify_token") || ""
  const verificationResultFromUrl = searchParams.get("verification") || ""

  const { backendReachable, error: backendError } = useCart()
  const {
    customer,
    isSessionLoading,
    isAuthenticating,
    authError,
    authNotice,
    login,
    resendVerification,
    register,
    logout,
    refreshProfile,
    setCustomer,
  } = useAccount()

  const [mode, setMode] = useState<AuthMode>(() =>
    verificationResultFromUrl === "success"
      ? "login"
      : resolveInitialAuthMode({ resetToken: resetTokenFromUrl, tab: tabFromUrl })
  )
  const [email, setEmail] = useState(() => emailFromUrl)
  const [password, setPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [resetToken, setResetToken] = useState(() => resetTokenFromUrl)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [phone, setPhone] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(() =>
    verificationResultFromUrl === "invalid"
      ? "Link weryfikacyjny jest nieprawidłowy lub wygasł."
      : null
  )
  const [formStatus, setFormStatus] = useState<string | null>(() =>
    verificationResultFromUrl === "success"
      ? "Adres e-mail potwierdzony. Możesz teraz się zalogować."
      : null
  )
  const [resetPending, setResetPending] = useState(false)
  const [verificationToken, setVerificationToken] = useState(verificationTokenFromUrl)
  const [verificationPending, setVerificationPending] = useState(false)

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setFormError(null)
    setFormStatus(null)
  }

  if (isSessionLoading && backendReachable) {
    return <p className="text-sm text-neutral-600 py-8">Sprawdzanie aktywnej sesji klienta...</p>
  }

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setFormStatus(null)

    const validation = validateAuthSubmission(mode, {
      email,
      password,
      newPassword,
      resetToken,
      firstName,
      lastName,
      phone,
    })

    if (!validation.valid) {
      setFormError(validation.message)
      return
    }

    if (mode === "forgot") {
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

    if (mode === "login") {
      await login(email, password)
    } else {
      const registered = await register({
        email,
        password,
        first_name: firstName,
        last_name: lastName,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      })
      if (registered) {
        setMode("login")
      }
    }
  }

  const handleVerifyEmail = async () => {
    if (!verificationToken) return
    setVerificationPending(true)
    setFormError(null)
    const result = await confirmEmailVerification(verificationToken)
    setVerificationPending(false)
    if (!result.ok) {
      setFormError(result.message)
      return
    }

    setVerificationToken("")
    setMode("login")
    setFormStatus("Adres e-mail potwierdzony. Możesz teraz się zalogować.")
    window.history.replaceState(null, "", "/konto?verification=success")
  }

  if (!customer) {
    const modeHeading =
      mode === "login"
        ? "Logowanie do konta"
        : mode === "register"
          ? "Rejestracja nowego konta"
          : mode === "forgot"
            ? "Odzyskiwanie hasła"
            : "Ustaw nowe hasło"

    const modeSubtitle =
      mode === "login"
        ? "Wprowadź dane swojego konta, aby zobaczyć zamówienia i zapisane adresy."
        : mode === "register"
          ? "Załóż konto klienta, aby zapisywać adresy i śledzić status realizacji zamówień."
          : mode === "forgot"
            ? "Podaj adres e-mail powiązany z kontem, aby otrzymać wiadomość z linkiem resetującym."
            : "Wprowadź token z wiadomości e-mail oraz nowe hasło do swojego konta."

    return (
      <div className="space-y-8">
        {verificationToken && (
          <section className="border border-neutral-200 bg-white p-6 rounded space-y-3">
            <h2 className="text-lg font-semibold text-neutral-950">Potwierdź adres e-mail</h2>
            <p className="text-sm text-neutral-600">
              Kliknij przycisk, aby aktywować konto. Link wygasa po 24 godzinach.
            </p>
            <button
              type="button"
              onClick={() => void handleVerifyEmail()}
              disabled={verificationPending}
              className="h-10 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors"
            >
              {verificationPending ? "Weryfikowanie..." : "Potwierdź adres e-mail"}
            </button>
          </section>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <section
            aria-label="Formularz uwierzytelniania"
            className="lg:col-span-7 border border-neutral-200 bg-white p-6 sm:p-8 rounded space-y-6"
          >
            <div className="flex border border-neutral-200 rounded p-1 bg-neutral-100">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex-1 py-2 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  mode === "login"
                    ? "bg-white text-neutral-950 shadow-sm"
                    : "text-neutral-600 hover:text-neutral-950"
                }`}
              >
                Logowanie
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`flex-1 py-2 px-3 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  mode === "register"
                    ? "bg-white text-neutral-950 shadow-sm"
                    : "text-neutral-600 hover:text-neutral-950"
                }`}
              >
                Rejestracja
              </button>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight text-neutral-950">
                {modeHeading}
              </h2>
              <p className="text-sm text-neutral-600 leading-relaxed">{modeSubtitle}</p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4" noValidate>
              {mode === "register" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="auth-first-name"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Imię
                    </label>
                    <input
                      id="auth-first-name"
                      autoComplete="given-name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Jan"
                      className="w-full h-11 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-last-name"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Nazwisko
                    </label>
                    <input
                      id="auth-last-name"
                      autoComplete="family-name"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Kowalski"
                      className="w-full h-11 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="auth-phone"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Telefon kontaktowy (opcjonalnie)
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      autoComplete="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+48 500 000 000"
                      className="w-full h-11 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                    />
                  </div>
                </div>
              )}

              {mode !== "reset" && (
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Adres e-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="twoj@email.pl"
                    className="w-full h-11 px-3 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                  />
                </div>
              )}

              {(mode === "login" || mode === "register") && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Hasło
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 znaków"
                      className="w-full h-11 pl-3 pr-11 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Ukryj wpisywane znaki" : "Odsłoń wpisywane znaki"}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-neutral-500 hover:text-neutral-950 transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {mode === "reset" && (
                <>
                  <div>
                    <label
                      htmlFor="auth-reset-token"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Token resetu hasła
                    </label>
                    <input
                      id="auth-reset-token"
                      value={resetToken}
                      onChange={(e) => setResetToken(e.target.value)}
                      placeholder="Wklej token otrzymany w wiadomości e-mail"
                      className="w-full h-11 px-3 text-sm font-mono bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-new-password"
                      className="block text-xs font-medium text-neutral-700 mb-1.5"
                    >
                      Nowe hasło
                    </label>
                    <div className="relative">
                      <input
                        id="auth-new-password"
                        type={showNewPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 znaków"
                        className="w-full h-11 pl-3 pr-11 text-sm bg-white border border-neutral-300 rounded focus:outline-none focus:border-neutral-950"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={
                          showNewPassword ? "Ukryj wpisywane znaki" : "Odsłoń wpisywane znaki"
                        }
                        aria-pressed={showNewPassword}
                        className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-neutral-500 hover:text-neutral-950 transition-colors"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {(formError || authError) && (
                <div
                  role="alert"
                  className="border border-red-200 bg-red-50 px-3.5 py-2.5 rounded text-xs text-red-800"
                >
                  {formError || authError}
                </div>
              )}

              {authNotice && (
                <div
                  role="status"
                  className="border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 rounded text-xs text-neutral-800"
                >
                  {authNotice}
                </div>
              )}

              {formStatus && (
                <div
                  role="status"
                  className="border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 rounded text-xs text-neutral-800"
                >
                  {formStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={isAuthenticating || resetPending}
                className="w-full h-11 px-5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-400 rounded transition-colors whitespace-nowrap shrink-0"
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

              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => void resendVerification(email, password)}
                  disabled={isAuthenticating || !email.trim() || !password}
                  className="w-full text-xs text-neutral-700 hover:text-neutral-950 underline underline-offset-4 disabled:text-neutral-400"
                >
                  {isAuthenticating ? "Wysyłanie..." : "Ponów wysyłkę linku weryfikacyjnego"}
                </button>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-600">
                {mode === "login" ? (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="hover:text-neutral-950 underline underline-offset-4"
                  >
                    Zapomniałeś hasła?
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="hover:text-neutral-950 underline underline-offset-4"
                  >
                    Wróć do logowania
                  </button>
                )}

                {mode === "forgot" && (
                  <button
                    type="button"
                    onClick={() => switchMode("reset")}
                    className="hover:text-neutral-950 underline underline-offset-4"
                  >
                    Mam już token resetu
                  </button>
                )}
              </div>
            </form>
          </section>

          <aside
            aria-label="Informacje o koncie klienta"
            className="lg:col-span-5 border border-neutral-200 bg-neutral-50 p-6 sm:p-8 rounded flex flex-col justify-between gap-8"
          >
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-neutral-950">Co zyskujesz z kontem?</h2>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Konto klienta synchronizuje Twoje zakupy bezpośrednio z panelem zamówień Medusa v2.
                </p>
              </div>

              <ol className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
                <li className="py-4 space-y-1">
                  <h3 className="text-sm font-semibold text-neutral-950">
                    01. Historia i status zamówień
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Podgląd złożonych zamówień, dat realizacji oraz szczegółów płatności w jednym miejscu.
                  </p>
                </li>
                <li className="py-4 space-y-1">
                  <h3 className="text-sm font-semibold text-neutral-950">
                    02. Zapisane adresy dostawy
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Szybsza realizacja koszyka z zapisanymi adresami dostawy na terenie Polski.
                  </p>
                </li>
                <li className="py-4 space-y-1">
                  <h3 className="text-sm font-semibold text-neutral-950">
                    03. Bezpieczna sesja HttpOnly
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Sesja klienta jest utrzymywana wyłącznie po stronie serwera bez ujawniania tokenów w pamięci przeglądarki.
                  </p>
                </li>
              </ol>
            </div>

            <div className="space-y-3 pt-2">
              <p className="text-xs text-neutral-600">
                Możesz też złożyć zamówienie bez zakładania konta bezpośrednio z poziomu koszyka.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/produkty"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Przeglądaj produkty</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/koszyk"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-950 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  <span>Przejdź do koszyka</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>

        {!backendReachable && (
          <BackendStatusNotice
            message={
              backendError ||
              "Logowanie oraz rejestracja wymagają aktywnego połączenia z backendem Medusa v2."
            }
            backendUrl={getMedusaBackendUrl()}
          />
        )}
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
