import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { validatePolishCheckoutWorkflow } from "../../../workflows/validate-polish-checkout"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const body = req.validatedBody as { postal_code: string; phone?: string }

  const { result } = await validatePolishCheckoutWorkflow(req.scope).run({
    input: {
      postalCode: body.postal_code,
      countryCode: "pl",
    },
  })

  res.status(200).json(result)
}
