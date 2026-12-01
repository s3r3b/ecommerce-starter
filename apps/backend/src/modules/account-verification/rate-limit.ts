const ACCOUNT_COOLDOWN_MS = 60 * 1000
const IP_WINDOW_MS = 60 * 60 * 1000
const IP_MAX_REQUESTS = 5

export function getAccountRetryAfterSeconds(lastSentAt: Date, now: Date): number | null {
  const remainingMs = ACCOUNT_COOLDOWN_MS - (now.getTime() - lastSentAt.getTime())
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : null
}

export function getIpRateLimitDecision(
  requestCount: number,
  windowStartedAt: Date,
  now: Date
):
  | { allowed: true; windowStartedAt: Date; requestCount: number }
  | { allowed: false; retryAfterSeconds: number } {
  const elapsed = now.getTime() - windowStartedAt.getTime()
  if (elapsed >= IP_WINDOW_MS) {
    return { allowed: true, windowStartedAt: now, requestCount: 1 }
  }
  if (requestCount >= IP_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((IP_WINDOW_MS - elapsed) / 1000),
    }
  }
  return { allowed: true, windowStartedAt, requestCount: requestCount + 1 }
}
