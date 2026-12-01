import {
  classifyMedusaError,
  getMedusaBackendUrl,
  getMedusaPublishableKey,
  type MedusaResult,
} from "./medusa-client"

export const AUTH_COOKIE_NAME = "_ecommerce_starter_auth"
const AUTH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

export function parseAuthTokenFromCookieHeader(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null
  const parts = cookieHeader.split(";")
  for (const part of parts) {
    const eqIndex = part.indexOf("=")
    if (eqIndex === -1) continue
    const name = part.slice(0, eqIndex).trim()
    if (name === AUTH_COOKIE_NAME) {
      const value = part.slice(eqIndex + 1).trim()
      if (!value) return null
      try {
        return decodeURIComponent(value)
      } catch {
        return value
      }
    }
  }
  return null
}

export function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase()
  if (forwardedProto) {
    return forwardedProto === "https"
  }
  try {
    return new URL(req.url).protocol === "https:"
  } catch {
    return false
  }
}

export function buildAuthCookieHeader(token: string, secure: boolean): string {
  const encoded = encodeURIComponent(token)
  const base = `${AUTH_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${AUTH_COOKIE_MAX_AGE_SECONDS}; HttpOnly`
  if (secure) {
    return `${base}; SameSite=None; Secure; Partitioned`
  }
  return `${base}; SameSite=Lax`
}

export function buildClearAuthCookieHeader(secure: boolean): string {
  const base = `${AUTH_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly`
  if (secure) {
    return `${base}; SameSite=None; Secure; Partitioned`
  }
  return `${base}; SameSite=Lax`
}

export function isSameOriginRequest(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site")?.toLowerCase()
  if (secFetchSite === "cross-site") {
    return false
  }

  const requestHost = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    (() => {
      try {
        return new URL(req.url).host
      } catch {
        return ""
      }
    })()
  )
    .split(",")[0]
    .trim()
    .toLowerCase()

  if (!requestHost) return false

  const origin = req.headers.get("origin")
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === requestHost
    } catch {
      return false
    }
  }

  const referer = req.headers.get("referer")
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === requestHost
    } catch {
      return false
    }
  }

  return true
}

export async function medusaServerFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
    body?: unknown
    token?: string
    includePublishableKey?: boolean
    headers?: Record<string, string>
  } = {}
): Promise<MedusaResult<T>> {
  const baseUrl = getMedusaBackendUrl().replace(/\/+$/, "")
  const targetUrl = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`
  const headers: Record<string, string> = {
    Accept: "application/json",
  }

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json"
  }

  if (options.includePublishableKey !== false) {
    const publishableKey = getMedusaPublishableKey()
    if (publishableKey) {
      headers["x-publishable-api-key"] = publishableKey
    }
  }

  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`
  }
  Object.assign(headers, options.headers)

  try {
    const response = await fetch(targetUrl, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    })

    const contentType = response.headers.get("content-type") || ""
    const rawText = await response.text()
    const parsed =
      rawText && contentType.includes("application/json")
        ? (JSON.parse(rawText) as Record<string, unknown>)
        : null

    if (!response.ok) {
      const errorMsg =
        (parsed && typeof parsed.message === "string" && parsed.message) ||
        rawText ||
        `Błąd Medusa API (${response.status})`
      return {
        ok: false,
        reason: "API_ERROR",
        status: response.status,
        message: errorMsg,
      }
    }

    return {
      ok: true,
      data: (parsed ?? (rawText as unknown)) as T,
    }
  } catch (error) {
    const classified = classifyMedusaError(error)
    return {
      ok: false,
      ...classified,
    }
  }
}

export function mapMedusaFailureStatus(result: { reason: string; status?: number }): number {
  if (result.reason === "BACKEND_UNREACHABLE") return 503
  if (typeof result.status === "number" && result.status >= 400 && result.status < 600) {
    return result.status
  }
  return 502
}
