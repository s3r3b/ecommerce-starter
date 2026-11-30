import React from "react"
import { AlertCircle } from "lucide-react"

interface BackendStatusNoticeProps {
  title?: string
  message: string
  backendUrl?: string
}

export function BackendStatusNotice({
  title = "Połączenie z backendem Medusa v2 nie jest aktywne",
  message,
  backendUrl,
}: BackendStatusNoticeProps) {
  return (
    <section
      aria-label="Status połączenia z backendem"
      className="border border-neutral-300 bg-neutral-50 p-6 sm:p-8 rounded"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-neutral-800 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-neutral-950">{title}</h2>
          <p className="text-sm text-neutral-700 leading-relaxed max-w-2xl">{message}</p>
          {backendUrl && (
            <p className="text-xs font-mono text-neutral-600">
              Skonfigurowany adres Store API: {backendUrl}
            </p>
          )}
          <div className="pt-2 border-t border-neutral-200 text-xs text-neutral-600 space-y-1">
            <p className="font-medium text-neutral-800">
              Uruchomienie pełnego stosu lokalnie (PostgreSQL + Medusa v2 + Next.js):
            </p>
            <p className="font-mono">docker compose up -d --build</p>
            <p className="font-mono">
              pnpm --filter @ecommerce-starter/backend db:migrate && pnpm seed
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
