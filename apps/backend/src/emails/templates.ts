export interface EmailBranding {
  storeName: string
  storeUrl: string
  supportEmail: string
}

export interface RenderedEmailTemplate {
  templateId: string
  subject: string
  html: string
  text: string
  data: Record<string, unknown>
}

export function getEmailBranding(env: NodeJS.ProcessEnv = process.env): EmailBranding {
  return {
    storeName: env.STORE_NAME?.trim() || "TEST STORE",
    storeUrl: env.NEXT_PUBLIC_SITE_URL?.trim() || env.APP_URL?.trim() || "http://localhost:3000",
    supportEmail: env.SUPPORT_EMAIL?.trim() || "kontakt@example.com",
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function wrapNeutralLayout(branding: EmailBranding, title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="pl">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:32px 16px;background:#f5f5f5;color:#111111;font-family:Arial,sans-serif;line-height:1.5;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e5;">
    <tr>
      <td style="padding:24px 32px;border-bottom:1px solid #e5e5e5;font-size:16px;font-weight:700;letter-spacing:0.04em;">
        ${escapeHtml(branding.storeName)}
      </td>
    </tr>
    <tr>
      <td style="padding:32px;font-size:14px;">
        <h1 style="margin:0 0 16px;font-size:20px;font-weight:600;">${escapeHtml(title)}</h1>
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;border-top:1px solid #e5e5e5;background:#fafafa;font-size:12px;color:#525252;">
        ${escapeHtml(branding.storeName)} · Kontakt: ${escapeHtml(branding.supportEmail)} · <a href="${escapeHtml(branding.storeUrl)}" style="color:#111111;">${escapeHtml(branding.storeUrl)}</a>
      </td>
    </tr>
  </table>
</body>
</html>`
}

export function buildOrderConfirmationEmail(
  input: {
    orderId: string
    displayId?: number | string
    totalFormatted?: string
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const orderNumber = String(input.displayId ?? input.orderId.slice(-6))
  const orderUrl = `${branding.storeUrl}/zamowienie/${encodeURIComponent(input.orderId)}`
  const subject = `[${branding.storeName}] Potwierdzenie zamówienia #${orderNumber}`

  const html = wrapNeutralLayout(
    branding,
    `Potwierdzenie zamówienia #${orderNumber}`,
    `<p>Dziękujemy za złożenie zamówienia w sklepie ${escapeHtml(branding.storeName)}.</p>
     ${input.totalFormatted ? `<p><strong>Wartość zamówienia:</strong> ${escapeHtml(input.totalFormatted)}</p>` : ""}
     <p><a href="${escapeHtml(orderUrl)}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;">Zobacz szczegóły zamówienia</a></p>`
  )

  return {
    templateId: process.env.SENDGRID_TEMPLATE_ORDER_CONFIRMATION || "order-confirmation",
    subject,
    html,
    text: `Potwierdzenie zamówienia #${orderNumber} w ${branding.storeName}. Szczegóły: ${orderUrl}`,
    data: {
      subject,
      order_id: input.orderId,
      order_number: orderNumber,
      order_url: orderUrl,
      total: input.totalFormatted || "",
      store_name: branding.storeName,
      html,
    },
  }
}

export function buildOrderStatusUpdateEmail(
  input: {
    orderId: string
    displayId?: number | string
    statusLabel: string
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const orderNumber = String(input.displayId ?? input.orderId.slice(-6))
  const orderUrl = `${branding.storeUrl}/zamowienie/${encodeURIComponent(input.orderId)}`
  const subject = `[${branding.storeName}] Aktualizacja statusu zamówienia #${orderNumber}`

  const html = wrapNeutralLayout(
    branding,
    `Zmiana statusu zamówienia #${orderNumber}`,
    `<p>Status Twojego zamówienia został zaktualizowany na: <strong>${escapeHtml(input.statusLabel)}</strong>.</p>
     <p><a href="${escapeHtml(orderUrl)}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;">Sprawdź zamówienie</a></p>`
  )

  return {
    templateId: process.env.SENDGRID_TEMPLATE_ORDER_STATUS || "order-status-updated",
    subject,
    html,
    text: `Status zamówienia #${orderNumber}: ${input.statusLabel}. Szczegóły: ${orderUrl}`,
    data: {
      subject,
      order_id: input.orderId,
      order_number: orderNumber,
      status: input.statusLabel,
      order_url: orderUrl,
      store_name: branding.storeName,
      html,
    },
  }
}

export function buildShipmentNotificationEmail(
  input: {
    fulfillmentId: string
    orderId?: string
    trackingNumbers?: string[]
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const subject = `[${branding.storeName}] Przesyłka została nadana`
  const trackingList = (input.trackingNumbers || []).filter(Boolean)

  const html = wrapNeutralLayout(
    branding,
    "Przesyłka została nadana",
    `<p>Twoje zamówienie zostało przekazane do wysyłki.</p>
     ${trackingList.length > 0 ? `<p><strong>Numer śledzenia:</strong> ${escapeHtml(trackingList.join(", "))}</p>` : ""}
     <p>Identyfikator realizacji: ${escapeHtml(input.fulfillmentId)}</p>`
  )

  return {
    templateId: process.env.SENDGRID_TEMPLATE_SHIPMENT || "shipment-created",
    subject,
    html,
    text: `Przesyłka (${input.fulfillmentId}) została nadana. ${trackingList.length > 0 ? `Śledzenie: ${trackingList.join(", ")}` : ""}`,
    data: {
      subject,
      fulfillment_id: input.fulfillmentId,
      order_id: input.orderId || "",
      tracking_numbers: trackingList,
      store_name: branding.storeName,
      html,
    },
  }
}

export function buildCustomerWelcomeEmail(
  input: {
    email: string
    firstName?: string | null
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const greetingName = input.firstName?.trim() || "Kliencie"
  const accountUrl = `${branding.storeUrl}/konto`
  const subject = `[${branding.storeName}] Witamy — konto zostało utworzone`

  const html = wrapNeutralLayout(
    branding,
    `Witamy w ${branding.storeName}`,
    `<p>Cześć ${escapeHtml(greetingName)},</p>
     <p>Twoje konto klienta dla adresu ${escapeHtml(input.email)} zostało pomyślnie zarejestrowane.</p>
     <p><a href="${escapeHtml(accountUrl)}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;">Przejdź do konta</a></p>`
  )

  return {
    templateId: process.env.SENDGRID_TEMPLATE_CUSTOMER_WELCOME || "customer-created",
    subject,
    html,
    text: `Witamy w ${branding.storeName}. Twoje konto (${input.email}) jest aktywne: ${accountUrl}`,
    data: {
      subject,
      email: input.email,
      first_name: greetingName,
      account_url: accountUrl,
      store_name: branding.storeName,
      html,
    },
  }
}

export function buildCustomerEmailVerificationEmail(
  input: {
    email: string
    firstName?: string | null
    token: string
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const greetingName = input.firstName?.trim() || "Kliencie"
  const verificationUrl = `${branding.storeUrl}/konto?verify_token=${encodeURIComponent(input.token)}`
  const subject = `[${branding.storeName}] Potwierdź adres e-mail`

  const html = wrapNeutralLayout(
    branding,
    "Potwierdź adres e-mail",
    `<p>Cześć ${escapeHtml(greetingName)},</p>
     <p>Potwierdź adres e-mail ${escapeHtml(input.email)}, aby aktywować konto klienta.</p>
     <p><a href="${escapeHtml(verificationUrl)}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;">Potwierdź adres e-mail</a></p>
     <p style="color:#525252;font-size:12px;">Link wygaśnie za 24 godziny. Jeśli nie zakładałeś konta, zignoruj tę wiadomość.</p>`
  )

  return {
    templateId: "customer-email-verification",
    subject,
    html,
    text: `Potwierdź adres e-mail, aby aktywować konto: ${verificationUrl}`,
    data: {
      subject,
      email: input.email,
      first_name: greetingName,
      verification_url: verificationUrl,
      store_name: branding.storeName,
      html,
    },
  }
}

export function buildPasswordResetEmail(
  input: {
    email: string
    resetToken: string
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const resetUrl = `${branding.storeUrl}/konto?reset_token=${encodeURIComponent(input.resetToken)}&email=${encodeURIComponent(input.email)}`
  const subject = `[${branding.storeName}] Resetowanie hasła`

  const html = wrapNeutralLayout(
    branding,
    "Resetowanie hasła",
    `<p>Otrzymaliśmy prośbę o ustawienie nowego hasła dla konta ${escapeHtml(input.email)}.</p>
     <p><a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;">Ustaw nowe hasło</a></p>
     <p style="color:#525252;font-size:12px;">Jeśli to nie Ty wysłałeś prośbę, zignoruj tę wiadomość.</p>`
  )

  return {
    templateId: process.env.SENDGRID_TEMPLATE_PASSWORD_RESET || "password-reset",
    subject,
    html,
    text: `Aby zresetować hasło w ${branding.storeName}, otwórz link: ${resetUrl}`,
    data: {
      subject,
      email: input.email,
      reset_url: resetUrl,
      store_name: branding.storeName,
      html,
    },
  }
}

export function buildNewsletterSubscriptionEmail(
  input: {
    email: string
    unsubscribeToken: string
  },
  branding: EmailBranding = getEmailBranding()
): RenderedEmailTemplate {
  const unsubscribeUrl = `${branding.storeUrl}/newsletter/wypisz?token=${encodeURIComponent(input.unsubscribeToken)}`
  const subject = `[${branding.storeName}] Potwierdzenie zapisu do newslettera`

  const html = wrapNeutralLayout(
    branding,
    "Potwierdzenie zapisu do newslettera",
    `<p>Dziękujemy za zapisanie adresu ${escapeHtml(input.email)} do newslettera ${escapeHtml(branding.storeName)}.</p>
     <p>Możesz w każdej chwili wycofać zgodę i zrezygnować z subskrypcji:</p>
     <p><a href="${escapeHtml(unsubscribeUrl)}" style="display:inline-block;padding:10px 18px;background:#111111;color:#ffffff;text-decoration:none;font-size:13px;">Wypisz się z newslettera</a></p>`
  )

  return {
    templateId: process.env.SENDGRID_TEMPLATE_NEWSLETTER || "newsletter-subscribed",
    subject,
    html,
    text: `Zapisano adres ${input.email} do newslettera ${branding.storeName}. Link rezygnacji: ${unsubscribeUrl}`,
    data: {
      subject,
      email: input.email,
      unsubscribe_url: unsubscribeUrl,
      store_name: branding.storeName,
      html,
    },
  }
}

