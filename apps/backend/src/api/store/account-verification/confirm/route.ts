import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { ACCOUNT_VERIFICATION_MODULE } from "../../../../modules/account-verification"
import type AccountVerificationModuleService from "../../../../modules/account-verification/service"

const ConfirmSchema = z.object({
  token: z.string().trim().min(1),
})

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const parsed = ConfirmSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ message: "Link weryfikacyjny jest nieprawidłowy lub wygasł." })
    return
  }

  const verificationService = req.scope.resolve<AccountVerificationModuleService>(
    ACCOUNT_VERIFICATION_MODULE
  )
  const result = await verificationService.verify(parsed.data.token, req.scope)
  if (result !== "verified") {
    res.status(400).json({ message: "Link weryfikacyjny jest nieprawidłowy lub wygasł." })
    return
  }

  res.status(200).json({ verified: true })
}
