"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import type { StoreCart } from "@/modules/cart/types"
import {
  addCartLineItem,
  clearStoredCartId,
  createCart,
  deleteCartLineItem,
  getStoredCartId,
  retrieveCart,
  updateCartLineItem,
} from "@/modules/cart/api"
import { getDefaultRegion, type StoreRegion } from "@/modules/regions/api"
import type { StoreCustomer } from "@/modules/account/api"
import {
  getCustomerSession,
  loginCustomerAccount,
  logoutCustomerAccount,
  registerCustomerAccount,
  resendCustomerVerification,
} from "@/modules/account/api"

interface CartContextValue {
  cart: StoreCart | null
  region: StoreRegion | null
  itemCount: number
  isLoading: boolean
  isMutating: boolean
  error: string | null
  backendReachable: boolean
  drawerOpen: boolean
  setDrawerOpen: (open: boolean) => void
  ensureCart: () => Promise<StoreCart | null>
  addItem: (variantId: string, quantity: number) => Promise<boolean>
  updateQuantity: (lineItemId: string, quantity: number) => Promise<void>
  removeItem: (lineItemId: string) => Promise<void>
  refreshCart: () => Promise<void>
  clearCartAfterOrder: () => void
  setCartState: (cart: StoreCart | null) => void
}

interface AccountContextValue {
  customer: StoreCustomer | null
  isSessionLoading: boolean
  isAuthenticating: boolean
  authError: string | null
  authNotice: string | null
  login: (email: string, password: string) => Promise<boolean>
  resendVerification: (email: string, password: string) => Promise<boolean>
  register: (input: {
    email: string
    password: string
    first_name: string
    last_name: string
    phone?: string
  }) => Promise<boolean>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
  setCustomer: (customer: StoreCustomer | null) => void
}

const CartContext = createContext<CartContextValue | null>(null)
const AccountContext = createContext<AccountContextValue | null>(null)

export function StorefrontProviders({
  children,
  initialRegion = null,
  initialBackendReachable,
}: {
  children: React.ReactNode
  initialRegion?: StoreRegion | null
  initialBackendReachable?: boolean
}) {
  const [cart, setCart] = useState<StoreCart | null>(null)
  const [region, setRegion] = useState<StoreRegion | null>(initialRegion)
  const [isLoading, setIsLoading] = useState(
    initialBackendReachable === undefined ? true : initialBackendReachable
  )
  const [isMutating, setIsMutating] = useState(false)
  const [error, setError] = useState<string | null>(
    initialBackendReachable === false
      ? "Backend Medusa v2 jest niedostępny pod skonfigurowanym adresem."
      : null
  )
  const [backendReachable, setBackendReachable] = useState(initialBackendReachable ?? true)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // Security: customer JWT stays strictly in an HttpOnly cookie managed by /api/auth/session.
  const [customer, setCustomer] = useState<StoreCustomer | null>(null)
  const [isSessionLoading, setIsSessionLoading] = useState(initialBackendReachable !== false)
  const [isAuthenticating, setIsAuthenticating] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  useEffect(() => {
    if (initialBackendReachable === false) {
      return
    }
    let active = true
    ;(async () => {
      let resolvedRegion = initialRegion
      if (!resolvedRegion) {
        const regionRes = await getDefaultRegion()
        if (!active) return
        if (!regionRes.ok) {
          setBackendReachable(false)
          setError(regionRes.message)
          setIsLoading(false)
          setIsSessionLoading(false)
          return
        }
        resolvedRegion = regionRes.data
        setRegion(resolvedRegion)
      }
      setBackendReachable(true)

      const [cartRes, sessionRes] = await Promise.all([
        (async () => {
          const existingCartId = getStoredCartId()
          return existingCartId ? retrieveCart(existingCartId) : null
        })(),
        getCustomerSession(),
      ])

      if (!active) return

      if (cartRes) {
        if (cartRes.ok) {
          setCart(cartRes.data)
        } else if (cartRes.status === 404) {
          clearStoredCartId()
        }
      }

      if (sessionRes.ok && sessionRes.data.authenticated) {
        setCustomer(sessionRes.data.customer)
      } else {
        setCustomer(null)
      }

      setIsSessionLoading(false)
      setIsLoading(false)
    })()
    return () => {
      active = false
    }
  }, [initialBackendReachable, initialRegion])

  const ensureCart = useCallback(async (): Promise<StoreCart | null> => {
    if (cart) return cart

    const existingId = getStoredCartId()
    if (existingId) {
      const retrieved = await retrieveCart(existingId)
      if (retrieved.ok) {
        setCart(retrieved.data)
        return retrieved.data
      }
      clearStoredCartId()
    }

    const created = await createCart(region?.id)
    if (!created.ok) {
      setError(created.message)
      setBackendReachable(created.reason !== "BACKEND_UNREACHABLE")
      return null
    }
    setCart(created.data)
    return created.data
  }, [cart, region?.id])

  const refreshCart = useCallback(async () => {
    const id = cart?.id || getStoredCartId()
    if (!id) return
    const res = await retrieveCart(id)
    if (res.ok) {
      setCart(res.data)
      setError(null)
    }
  }, [cart?.id])

  const addItem = useCallback(
    async (variantId: string, quantity: number): Promise<boolean> => {
      setIsMutating(true)
      setError(null)
      const activeCart = await ensureCart()
      if (!activeCart) {
        setIsMutating(false)
        return false
      }

      const res = await addCartLineItem(activeCart.id, variantId, quantity)
      setIsMutating(false)
      if (!res.ok) {
        setError(res.message)
        return false
      }
      setCart(res.data)
      setDrawerOpen(true)
      return true
    },
    [ensureCart]
  )

  const updateQuantity = useCallback(
    async (lineItemId: string, quantity: number) => {
      if (!cart) return
      setIsMutating(true)
      setError(null)
      if (quantity <= 0) {
        const res = await deleteCartLineItem(cart.id, lineItemId)
        setIsMutating(false)
        if (!res.ok) {
          setError(res.message)
          return
        }
        setCart(res.data)
        return
      }
      const res = await updateCartLineItem(cart.id, lineItemId, quantity)
      setIsMutating(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      setCart(res.data)
    },
    [cart]
  )

  const removeItem = useCallback(
    async (lineItemId: string) => {
      if (!cart) return
      setIsMutating(true)
      setError(null)
      const res = await deleteCartLineItem(cart.id, lineItemId)
      setIsMutating(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      setCart(res.data)
    },
    [cart]
  )

  const clearCartAfterOrder = useCallback(() => {
    clearStoredCartId()
    setCart(null)
    setDrawerOpen(false)
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setIsAuthenticating(true)
    setAuthError(null)
    setAuthNotice(null)
    const res = await loginCustomerAccount({ email, password })
    setIsAuthenticating(false)
    if (!res.ok) {
      setAuthError(res.message)
      return false
    }
    setCustomer(res.data.customer)
    return true
  }, [])

  const resendVerification = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setIsAuthenticating(true)
      setAuthError(null)
      setAuthNotice(null)
      const res = await resendCustomerVerification({ email, password })
      setIsAuthenticating(false)
      if (!res.ok) {
        setAuthError(res.message)
        return false
      }
      setAuthNotice(res.data.message)
      return true
    },
    []
  )

  const register = useCallback(
    async (input: {
      email: string
      password: string
      first_name: string
      last_name: string
      phone?: string
    }): Promise<boolean> => {
      setIsAuthenticating(true)
      setAuthError(null)
      setAuthNotice(null)
      const res = await registerCustomerAccount(input)
      setIsAuthenticating(false)
      if (!res.ok) {
        setAuthError(res.message)
        return false
      }
      if (!res.data.authenticated) {
        setCustomer(null)
        setAuthNotice(res.data.message)
        return true
      }

      setCustomer(res.data.customer)
      return true
    },
    []
  )

  const logout = useCallback(async () => {
    await logoutCustomerAccount()
    setCustomer(null)
    setAuthError(null)
    setAuthNotice(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    const res = await getCustomerSession()
    if (res.ok) {
      setCustomer(res.data.authenticated ? res.data.customer : null)
    }
  }, [])

  const itemCount = useMemo(
    () => (cart?.items || []).reduce((sum, item) => sum + item.quantity, 0),
    [cart?.items]
  )

  const cartValue = useMemo<CartContextValue>(
    () => ({
      cart,
      region,
      itemCount,
      isLoading,
      isMutating,
      error,
      backendReachable,
      drawerOpen,
      setDrawerOpen,
      ensureCart,
      addItem,
      updateQuantity,
      removeItem,
      refreshCart,
      clearCartAfterOrder,
      setCartState: setCart,
    }),
    [
      cart,
      region,
      itemCount,
      isLoading,
      isMutating,
      error,
      backendReachable,
      drawerOpen,
      ensureCart,
      addItem,
      updateQuantity,
      removeItem,
      refreshCart,
      clearCartAfterOrder,
    ]
  )

  const accountValue = useMemo<AccountContextValue>(
    () => ({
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
    }),
    [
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
    ]
  )

  return (
    <AccountContext.Provider value={accountValue}>
      <CartContext.Provider value={cartValue}>{children}</CartContext.Provider>
    </AccountContext.Provider>
  )
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within StorefrontProviders")
  return ctx
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext)
  if (!ctx) throw new Error("useAccount must be used within StorefrontProviders")
  return ctx
}
