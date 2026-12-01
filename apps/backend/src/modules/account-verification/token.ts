import crypto from "node:crypto"

export type VerificationTokenRepository = {
  consume: (tokenHash: string, now: Date) => Promise<boolean>
  isExpired: (tokenHash: string, now: Date) => Promise<boolean>
}

export function hashVerificationToken(token: string): string {
  return crypto.createHash("sha256").update(token.trim()).digest("hex")
}

export async function verifyEmailToken(
  token: string,
  repository: VerificationTokenRepository,
  now = new Date()
): Promise<"verified" | "invalid" | "expired"> {
  const tokenHash = hashVerificationToken(token)
  if (await repository.consume(tokenHash, now)) {
    return "verified"
  }
  return (await repository.isExpired(tokenHash, now)) ? "expired" : "invalid"
}
