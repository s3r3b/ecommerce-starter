import { classifyMedusaError, type MedusaResult } from "@/lib/medusa-client"
import type { StoreCartAddress, StoreOrder } from "@/modules/cart/types"

export interface StoreCustomer {
  id: string
  email: string
  first_name?: string | null
  last_name?: string | null
  phone?: string | null
  company_name?: string | null
  addresses?: Array<StoreCartAddress & { id: string; address_name?: string | null }>
}

async function bffRequest<T>(
  url: string,
  options: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown } = {}
): Promise<MedusaResult<T>> {
  try {
    const response = await fetch(url, {
      method: options.method || "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    })

    const payload = (await response.json().catch(() => null)) as
      | (T & { message?: string; reason?: "BACKEND_UNREACHABLE" | "CONFIG_MISSING" | "API_ERROR" })
      | null

    if (!response.ok) {
      return {
        ok: false,
        reason: payload?.reason || (response.status === 503 ? "BACKEND_UNREACHABLE" : "API_ERROR"),
        status: response.status,
        message: payload?.message || `Błąd żądania (${response.status}).`,
      }
    }

    return { ok: true, data: payload as T }
  } catch (error) {
    const classified = classifyMedusaError(error)
    return { ok: false, ...classified }
  }
}

export async function getCustomerSession(): Promise<
  MedusaResult<{ authenticated: boolean; customer: StoreCustomer | null }>
> {
  return bffRequest<{ authenticated: boolean; customer: StoreCustomer | null }>(
    "/api/auth/session",
    { method: "GET" }
  )
}

export async function registerCustomerAccount(input: {
  email: string
  password: string
  first_name: string
  last_name: string
  phone?: string
}): Promise<
  MedusaResult<
    | { authenticated: true; customer: StoreCustomer }
    | {
        authenticated: false
        verificationRequired: true
        email: string
        emailSent?: boolean
        message: string
      }
  >
> {
  return bffRequest<
    | { authenticated: true; customer: StoreCustomer }
    | {
        authenticated: false
        verificationRequired: true
        email: string
        emailSent?: boolean
        message: string
      }
  >("/api/auth/session", {
    method: "POST",
    body: {
      action: "register",
      email: input.email.trim(),
      password: input.password,
      first_name: input.first_name.trim(),
      last_name: input.last_name.trim(),
      ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
    },
  })
}

export async function loginCustomerAccount(input: {
  email: string
  password: string
}): Promise<MedusaResult<{ authenticated: boolean; customer: StoreCustomer }>> {
  return bffRequest<{ authenticated: boolean; customer: StoreCustomer }>("/api/auth/session", {
    method: "POST",
    body: {
      action: "login",
      email: input.email.trim(),
      password: input.password,
    },
  })
}

export async function resendCustomerVerification(input: {
  email: string
  password: string
}): Promise<MedusaResult<{ sent: boolean; message: string }>> {
  return bffRequest<{ sent: boolean; message: string }>("/api/auth/session", {
    method: "POST",
    body: {
      action: "resend-verification",
      email: input.email.trim(),
      password: input.password,
    },
  })
}

export async function logoutCustomerAccount(): Promise<MedusaResult<{ authenticated: boolean }>> {
  return bffRequest<{ authenticated: boolean }>("/api/auth/session", {
    method: "DELETE",
  })
}

export async function confirmEmailVerification(
  token: string
): Promise<MedusaResult<{ verified: boolean }>> {
  return bffRequest<{ verified: boolean }>("/api/auth/verify-email", {
    method: "POST",
    body: { token },
  })
}

export async function requestPasswordReset(
  email: string
): Promise<MedusaResult<{ requested: boolean; message: string }>> {
  return bffRequest<{ requested: boolean; message: string }>("/api/auth/password-reset", {
    method: "POST",
    body: { email: email.trim() },
  })
}

export async function confirmPasswordReset(input: {
  token: string
  password: string
}): Promise<MedusaResult<{ updated: boolean; message: string }>> {
  return bffRequest<{ updated: boolean; message: string }>("/api/auth/password-reset", {
    method: "PATCH",
    body: {
      token: input.token.trim(),
      password: input.password,
    },
  })
}

export async function updateCustomerProfile(payload: {
  first_name?: string
  last_name?: string
  phone?: string
  company_name?: string
}): Promise<MedusaResult<StoreCustomer>> {
  const res = await bffRequest<{ customer: StoreCustomer }>("/api/account/profile", {
    method: "PATCH",
    body: payload,
  })
  if (!res.ok) return res
  return { ok: true, data: res.data.customer }
}

export async function addCustomerAddress(
  address: StoreCartAddress & { address_name?: string }
): Promise<MedusaResult<StoreCustomer>> {
  const res = await bffRequest<{ customer: StoreCustomer }>("/api/account/addresses", {
    method: "POST",
    body: address,
  })
  if (!res.ok) return res
  return { ok: true, data: res.data.customer }
}

export async function deleteCustomerAddress(addressId: string): Promise<MedusaResult<void>> {
  const res = await bffRequest<{ deleted: boolean }>("/api/account/addresses", {
    method: "DELETE",
    body: { addressId },
  })
  if (!res.ok) return res
  return { ok: true, data: undefined }
}

export async function listCustomerOrders(): Promise<MedusaResult<StoreOrder[]>> {
  const res = await bffRequest<{ orders: StoreOrder[] }>("/api/account/orders", {
    method: "GET",
  })
  if (!res.ok) return res
  return { ok: true, data: res.data.orders || [] }
}
