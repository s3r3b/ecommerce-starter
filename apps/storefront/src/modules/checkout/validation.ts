import { z } from "zod"

export const PolishPostalCodeRegex = /^\d{2}-\d{3}$/

export const AddressSchema = z.object({
  first_name: z.string().trim().min(2, "Imię musi mieć minimum 2 znaki."),
  last_name: z.string().trim().min(2, "Nazwisko musi mieć minimum 2 znaki."),
  address_1: z.string().trim().min(3, "Podaj ulicę i numer budynku."),
  address_2: z.string().trim().optional(),
  postal_code: z
    .string()
    .trim()
    .regex(PolishPostalCodeRegex, "Kod pocztowy musi mieć format XX-XXX (np. 00-001)."),
  city: z.string().trim().min(2, "Podaj nazwę miejscowości."),
  country_code: z.string().trim().length(2).default("pl"),
  phone: z
    .string()
    .trim()
    .min(9, "Numer telefonu musi mieć minimum 9 znaków.")
    .max(20, "Numer telefonu jest za długi."),
  company: z.string().trim().optional(),
})

export const CheckoutContactSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
  shipping_address: AddressSchema,
  same_as_billing: z.boolean().default(true),
  billing_address: AddressSchema.optional(),
})

export type AddressFormValues = z.infer<typeof AddressSchema>
export type CheckoutContactValues = z.infer<typeof CheckoutContactSchema>

export function validateCheckoutContact(values: CheckoutContactValues): {
  valid: boolean
  fieldErrors: Record<string, string>
} {
  const result = CheckoutContactSchema.safeParse(values)
  const fieldErrors: Record<string, string> = {}

  if (!result.success) {
    for (const issue of result.error.issues) {
      const pathKey = issue.path.join(".")
      if (!fieldErrors[pathKey]) {
        fieldErrors[pathKey] = issue.message
      }
    }
    return { valid: false, fieldErrors }
  }

  if (!values.same_as_billing && !values.billing_address) {
    fieldErrors["billing_address.address_1"] = "Uzupełnij adres rozliczeniowy."
    return { valid: false, fieldErrors }
  }

  return { valid: true, fieldErrors: {} }
}
