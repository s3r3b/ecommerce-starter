import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildShipmentNotificationEmail } from "../emails/templates"

export default async function shipmentCreatedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string; no_notification?: boolean }>) {
  if (data.no_notification) return

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notificationModuleService = container.resolve(Modules.NOTIFICATION)

  const { data: fulfillments } = await query.graph({
    entity: "fulfillment",
    fields: ["id", "labels.tracking_number", "order.id", "order.email"],
    filters: { id: data.id },
  })

  const fulfillment = fulfillments[0] as
    | {
        id: string
        labels?: Array<{ tracking_number?: string }>
        order?: { id?: string; email?: string | null }
      }
    | undefined

  const emailAddress = fulfillment?.order?.email
  if (!emailAddress) {
    logger.warn(`[ShipmentCreated] Brak adresu e-mail dla wysyłki ${data.id}.`)
    return
  }

  const trackingNumbers = (fulfillment.labels || [])
    .map((l) => l.tracking_number)
    .filter((t): t is string => Boolean(t))

  const email = buildShipmentNotificationEmail({
    fulfillmentId: fulfillment.id,
    orderId: fulfillment.order?.id,
    trackingNumbers,
  })

  await notificationModuleService.createNotifications({
    to: emailAddress,
    channel: "email",
    template: email.templateId,
    data: email.data,
  })

  logger.info(`[ShipmentCreated] Wysłano powiadomienie o wysyłce ${fulfillment.id}.`)
}

export const config: SubscriberConfig = {
  event: "shipment.created",
}
