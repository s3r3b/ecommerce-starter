import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { z } from "zod"
import { getEmailBranding } from "../../../emails/templates"

const NewsletterSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
})

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = NewsletterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues[0]?.message || "Nieprawidłowy e-mail." })
    return
  }

  const notificationModuleService = req.scope.resolve(Modules.NOTIFICATION)
  const branding = getEmailBranding()

  await notificationModuleService.createNotifications({
    to: parsed.data.email,
    channel: "email",
    template: process.env.SENDGRID_TEMPLATE_NEWSLETTER || "newsletter-subscribed",
    data: {
      subject: `[${branding.storeName}] Potwierdzenie zapisu do newslettera`,
      email: parsed.data.email,
      store_name: branding.storeName,
    },
  })

  res.status(200).json({ subscribed: true, email: parsed.data.email })
}
