import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildOrderStatusUpdateEmail } from "../emails/templates"

export default async function orderStatusUpdatedHandler({
  event: { name, data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notificationModuleService = container.resolve(Modules.NOTIFICATION)

  const { data: orders } = await query.graph({
    entity: "order",
    fields: ["id", "display_id", "email", "status"],
    filters: { id: data.id },
  })

  const order = orders[0] as
    | { id: string; display_id?: number; email?: string | null; status?: string }
    | undefined

  if (!order?.email) return

  const statusLabel =
    name === "order.canceled"
      ? "Anulowane"
      : name === "order.completed"
        ? "Zrealizowane"
        : order.status || "Zaktualizowane"

  const email = buildOrderStatusUpdateEmail({
    orderId: order.id,
    displayId: order.display_id,
    statusLabel,
  })

  await notificationModuleService.createNotifications({
    to: order.email,
    channel: "email",
    template: email.templateId,
    data: email.data,
  })

  logger.info(`[OrderStatus] Wysłano aktualizację statusu (${statusLabel}) dla zamówienia ${order.id}.`)
}

export const config: SubscriberConfig = {
  event: ["order.completed", "order.canceled"],
}
