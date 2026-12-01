export interface SendGridMarketingSyncResult {
  configured: boolean
  synced: boolean
  error?: string
}

/**
 * Optionally synchronizes a subscribed email to a SendGrid Marketing Contacts list
 * when SENDGRID_API_KEY and SENDGRID_MARKETING_LIST_ID are configured.
 */
export async function syncContactToSendGridMarketing(
  email: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<SendGridMarketingSyncResult> {
  const apiKey = env.SENDGRID_API_KEY?.trim()
  const listId = env.SENDGRID_MARKETING_LIST_ID?.trim()

  if (!apiKey || !listId) {
    return { configured: false, synced: false }
  }

  try {
    const response = await fetch("https://api.sendgrid.com/v3/marketing/contacts", {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        list_ids: [listId],
        contacts: [{ email: email.trim().toLowerCase() }],
      }),
    })

    if (!response.ok) {
      const detail = await response.text()
      return {
        configured: true,
        synced: false,
        error: `SendGrid Marketing API ${response.status}: ${detail}`,
      }
    }

    return { configured: true, synced: true }
  } catch (error) {
    return {
      configured: true,
      synced: false,
      error: error instanceof Error ? error.message : "Unknown SendGrid sync error",
    }
  }
}

/**
 * Optionally removes a contact from the configured SendGrid Marketing list on unsubscribe.
 */
export async function removeContactFromSendGridMarketing(
  email: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<SendGridMarketingSyncResult> {
  const apiKey = env.SENDGRID_API_KEY?.trim()
  const listId = env.SENDGRID_MARKETING_LIST_ID?.trim()

  if (!apiKey || !listId) {
    return { configured: false, synced: false }
  }

  try {
    const searchRes = await fetch("https://api.sendgrid.com/v3/marketing/contacts/search/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ emails: [email.trim().toLowerCase()] }),
    })

    if (!searchRes.ok) {
      return { configured: true, synced: false, error: `SendGrid lookup ${searchRes.status}` }
    }

    const payload = (await searchRes.json()) as {
      result?: Record<string, { contact?: { id?: string } }>
    }
    const contactId = payload.result?.[email.trim().toLowerCase()]?.contact?.id
    if (!contactId) {
      return { configured: true, synced: true }
    }

    const removeRes = await fetch(
      `https://api.sendgrid.com/v3/marketing/lists/${encodeURIComponent(listId)}/contacts?contact_ids=${encodeURIComponent(contactId)}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      }
    )

    return {
      configured: true,
      synced: removeRes.ok,
      ...(!removeRes.ok ? { error: `SendGrid remove ${removeRes.status}` } : {}),
    }
  } catch (error) {
    return {
      configured: true,
      synced: false,
      error: error instanceof Error ? error.message : "Unknown SendGrid unsubscribe error",
    }
  }
}
