import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildCustomerWelcomeEmail } from "../emails/templates"

export default async function customerCreatedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notificationModuleService = container.resolve(Modules.NOTIFICATION)

  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name"],
    filters: { id: data.id },
  })

  const customer = customers[0] as
    | { id: string; email?: string | null; first_name?: string | null }
    | undefined

  if (!customer?.email) return

  const email = buildCustomerWelcomeEmail({
    email: customer.email,
    firstName: customer.first_name,
  })

  await notificationModuleService.createNotifications({
    to: customer.email,
    channel: "email",
    template: email.templateId,
    data: email.data,
  })

  logger.info(`[CustomerCreated] Wysłano powitanie dla klienta ${customer.id}.`)
}

export const config: SubscriberConfig = {
  event: "customer.created",
}
