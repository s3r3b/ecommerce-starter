import { authenticate, defineMiddlewares, validateAndTransformBody } from "@medusajs/framework/http"
import { z } from "zod"

const PolishCheckoutValidationSchema = z.object({
  postal_code: z.string().regex(/^\d{2}-\d{3}$/, "Wymagany format kodu pocztowego XX-XXX"),
  phone: z.string().min(7).max(24).optional(),
})

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store/account-verification",
      method: ["GET", "POST"],
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      matcher: "/store/account-verification/confirm",
      method: "POST",
      middlewares: [
        validateAndTransformBody(
          z.object({
            token: z.string().trim().min(1),
          })
        ),
      ],
    },
    {
      matcher: "/store/validate-checkout",
      method: "POST",
      middlewares: [validateAndTransformBody(PolishCheckoutValidationSchema)],
    },
  ],
})
