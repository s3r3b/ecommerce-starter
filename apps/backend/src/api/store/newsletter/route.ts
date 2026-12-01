import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { z } from "zod"
import { buildNewsletterSubscriptionEmail } from "../../../emails/templates"
import { syncContactToSendGridMarketing } from "../../../lib/sendgrid-marketing"
import { NEWSLETTER_MODULE } from "../../../modules/newsletter"
import type NewsletterModuleService from "../../../modules/newsletter/service"

const NewsletterSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
  consent: z.boolean().refine((val) => val === true, {
    message: "Wymagana jest wyraźna zgoda na otrzymywanie newslettera.",
  }),
  source: z.string().trim().max(64).optional(),
})

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = NewsletterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || "Nieprawidłowe dane." })
    return
  }

  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const newsletterService = req.scope.resolve<NewsletterModuleService>(NEWSLETTER_MODULE)
  const notificationModuleService = req.scope.resolve(Modules.NOTIFICATION)

  const record = await newsletterService.subscribe(
    parsed.data.email,
    parsed.data.source || "storefront_footer"
  )

  const email = buildNewsletterSubscriptionEmail({
    email: record.email,
    unsubscribeToken: record.unsubscribeToken,
  })

  if (!record.alreadySubscribed) {
    await notificationModuleService.createNotifications({
      to: record.email,
      channel: "email",
      template: email.templateId,
      data: email.data,
    })
  }

  const marketingSync = await syncContactToSendGridMarketing(record.email)
  if (marketingSync.configured && !marketingSync.synced) {
    logger.warn(`[Newsletter] SendGrid Marketing sync failed for ${record.email}: ${marketingSync.error}`)
  }

  res.status(200).json({
    subscribed: true,
    email: record.email,
    alreadySubscribed: record.alreadySubscribed,
    marketingSynced: marketingSync.synced,
  })
}
