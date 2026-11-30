import Medusa from "@medusajs/js-sdk"

export type MedusaFailureReason = "BACKEND_UNREACHABLE" | "CONFIG_MISSING" | "API_ERROR"

export type MedusaResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: MedusaFailureReason; message: string; status?: number }

export function getMedusaBackendUrl(): string {
  if (typeof window === "undefined") {
    return (
      process.env.MEDUSA_BACKEND_URL ||
      process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL ||
      "http://localhost:9000"
    )
  }
  return process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
}

export function getMedusaPublishableKey(): string | undefined {
  const key = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY?.trim()
  return key && key.length > 0 ? key : undefined
}

export function createMedusaSdk(): Medusa {
  return new Medusa({
    baseUrl: getMedusaBackendUrl(),
    debug: process.env.NODE_ENV === "development",
    publishableKey: getMedusaPublishableKey(),
  })
}

export const medusaSdk = createMedusaSdk()

export function classifyMedusaError(error: unknown): {
  reason: MedusaFailureReason
  message: string
  status?: number
} {
  if (error && typeof error === "object") {
    const err = error as { status?: number; message?: string; cause?: unknown }
    if (typeof err.status === "number") {
      return {
        reason: "API_ERROR",
        status: err.status,
        message: err.message || `Błąd Medusa Store API (${err.status})`,
      }
    }
    const msg = err.message || "Brak połączenia z backendem Medusa"
    if (
      msg.includes("fetch failed") ||
      msg.includes("ECONNREFUSED") ||
      msg.includes("Failed to fetch") ||
      msg.includes("NetworkError")
    ) {
      return {
        reason: "BACKEND_UNREACHABLE",
        message: "Backend Medusa v2 jest niedostępny pod skonfigurowanym adresem.",
      }
    }
    return { reason: "API_ERROR", message: msg }
  }

  return {
    reason: "BACKEND_UNREACHABLE",
    message: "Nie udało się połączyć z serwerem Medusa v2.",
  }
}

export async function safeMedusaCall<T>(operation: () => Promise<T>): Promise<MedusaResult<T>> {
  try {
    const data = await operation()
    return { ok: true, data }
  } catch (error) {
    const classified = classifyMedusaError(error)
    return { ok: false, ...classified }
  }
}
