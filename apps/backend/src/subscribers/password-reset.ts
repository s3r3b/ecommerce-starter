import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildPasswordResetEmail } from "../emails/templates"

export default async function passwordResetHandler({
  event: { data },
  container,
}: SubscriberArgs<{ entity_id: string; actor_type: string; token: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const notificationModuleService = container.resolve(Modules.NOTIFICATION)

  if (!data.entity_id || !data.token) {
    logger.warn("[PasswordReset] Brak entity_id lub tokenu resetującego.")
    return
  }

  const email = buildPasswordResetEmail({
    email: data.entity_id,
    resetToken: data.token,
  })

  await notificationModuleService.createNotifications({
    to: data.entity_id,
    channel: "email",
    template: email.templateId,
    data: email.data,
  })

  logger.info(`[PasswordReset] Wysłano link resetowania hasła dla typu aktora ${data.actor_type}.`)
}

export const config: SubscriberConfig = {
  event: "auth.password_reset",
}
