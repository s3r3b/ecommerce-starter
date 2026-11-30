import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildOrderConfirmationEmail } from "../emails/templates"

export default async function orderPlacedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notificationModuleService = container.resolve(Modules.NOTIFICATION)

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "currency_code", "total"],
    filters: { id: data.id },
  })

  const order = orders[0] as
    | { id: string; display_id?: number; email?: string | null; currency_code?: string; total?: number }
    | undefined

  if (!order?.email) {
    logger.warn(`[OrderPlaced] Pominięto powiadomienie e-mail dla zamówienia ${data.id}: brak adresu e-mail.`)
    return
  }

  const totalFormatted =
    typeof order.total === "number"
      ? `${order.total.toFixed(2)} ${(order.currency_code || "pln").toUpperCase()}`
      : undefined

  const email = buildOrderConfirmationEmail({
    orderId: order.id,
    displayId: order.display_id,
    totalFormatted,
  })

  await notificationModuleService.createNotifications({
    to: order.email,
    channel: "email",
    template: email.templateId,
    data: email.data,
  })

  logger.info(`[OrderPlaced] Wysłano potwierdzenie zamówienia ${order.id} przez Notification Module.`)
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
