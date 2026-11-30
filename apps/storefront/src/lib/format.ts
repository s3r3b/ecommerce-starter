export function formatPrice(
  amount: number | null | undefined,
  currencyCode = "pln",
  locale = "pl-PL"
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return "—"
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode.toUpperCase(),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDatePL(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return "—"
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput
  if (Number.isNaN(date.getTime())) return "—"

  return new Intl.DateTimeFormat("pl-PL", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date)
}

export function sanitizeImageUrl(url: string | null | undefined, fallback = "/images/product-1.svg"): string {
  if (!url) return fallback
  const trimmed = url.trim()
  if (trimmed.startsWith("/")) return trimmed

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed
    }
  } catch {
    return fallback
  }

  return fallback
}
