import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "zod"
import { removeContactFromSendGridMarketing } from "../../../../lib/sendgrid-marketing"
import { NEWSLETTER_MODULE } from "../../../../modules/newsletter"
import type NewsletterModuleService from "../../../../modules/newsletter/service"

const UnsubscribeSchema = z.object({
  token: z.string().trim().min(16, "Nieprawidłowy token wypisania z newslettera."),
})

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = UnsubscribeSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || "Nieprawidłowy token." })
    return
  }

  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const newsletterService = req.scope.resolve<NewsletterModuleService>(NEWSLETTER_MODULE)
  const result = await newsletterService.unsubscribeByToken(parsed.data.token)

  if (!result.unsubscribed || !result.email) {
    res.status(404).json({ message: "Nie znaleziono subskrypcji dla podanego tokenu." })
    return
  }

  const marketingRemoval = await removeContactFromSendGridMarketing(result.email)
  if (marketingRemoval.configured && !marketingRemoval.synced) {
    logger.warn(
      `[Newsletter] SendGrid Marketing removal failed for ${result.email}: ${marketingRemoval.error}`
    )
  }

  res.status(200).json({
    unsubscribed: true,
    email: result.email,
  })
}
