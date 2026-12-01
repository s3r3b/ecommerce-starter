import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildCustomerEmailVerificationEmail } from "../../../emails/templates"
import { sendResendEmail } from "../../../lib/resend-email"
import { ACCOUNT_VERIFICATION_MODULE } from "../../../modules/account-verification"
import type AccountVerificationModuleService from "../../../modules/account-verification/service"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  if (!customerId) {
    res.status(401).json({ message: "Zaloguj się na konto klienta." })
    return
  }

  const verificationService = req.scope.resolve<AccountVerificationModuleService>(
    ACCOUNT_VERIFICATION_MODULE
  )
  res.status(200).json(await verificationService.getStatus(customerId))
}

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  if (!customerId) {
    res.status(401).json({ message: "Zaloguj się na konto klienta." })
    return
  }

  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const verificationService = req.scope.resolve<AccountVerificationModuleService>(
    ACCOUNT_VERIFICATION_MODULE
  )
  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name"],
    filters: { id: customerId },
  })
  const customer = customers[0] as
    | { id: string; email?: string | null; first_name?: string | null }
    | undefined

  if (!customer?.email) {
    res.status(404).json({ message: "Nie znaleziono adresu e-mail konta klienta." })
    return
  }

  const requestedIp = req.headers["x-client-ip"]
  const clientIp = (Array.isArray(requestedIp) ? requestedIp[0] : requestedIp) || req.ip || "unknown"
  const issue = await verificationService.issue(customer.id, customer.email, req.scope, clientIp)
  if (issue.verified) {
    res.status(200).json({ sent: false, verified: true })
    return
  }
  if ("retryAfterSeconds" in issue) {
    res.status(429).json({
      message: "Link został już wysłany lub osiągnięto limit wysyłek. Spróbuj ponownie później.",
      retry_after_seconds: issue.retryAfterSeconds,
    })
    return
  }

  const email = buildCustomerEmailVerificationEmail({
    email: customer.email,
    firstName: customer.first_name,
    token: issue.token,
  })

  try {
    await sendResendEmail({
      to: customer.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
  } catch (error) {
    logger.error(
      `[AccountVerification] Nie udało się wysłać maila weryfikacyjnego dla klienta ${customer.id}: ${
        error instanceof Error ? error.message : "nieznany błąd"
      }`
    )
    res.status(503).json({
      message: "Nie udało się wysłać wiadomości weryfikacyjnej. Spróbuj ponownie później.",
    })
    return
  }

  logger.info(`[AccountVerification] Wysłano mail weryfikacyjny dla klienta ${customer.id}.`)
  res.status(200).json({ sent: true, verified: false })
}
