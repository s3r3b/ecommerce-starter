import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"

export interface PolishAddressCheckInput {
  postalCode: string
  countryCode: string
}

const checkPolishAddressStep = createStep(
  "check-polish-address-step",
  async (input: PolishAddressCheckInput) => {
    const normalizedCountry = input.countryCode.trim().toLowerCase()
    const isValid =
      normalizedCountry !== "pl" || /^\d{2}-\d{3}$/.test(input.postalCode.trim())

    return new StepResponse({
      valid: isValid,
      countryCode: normalizedCountry,
      normalizedPostalCode: input.postalCode.trim(),
    })
  }
)

export const validatePolishCheckoutWorkflow = createWorkflow(
  "validate-polish-checkout",
  (input: PolishAddressCheckInput) => {
    const result = checkPolishAddressStep(input)
    return new WorkflowResponse(result)
  }
)
