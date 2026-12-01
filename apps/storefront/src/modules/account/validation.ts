import { z } from "zod"

export type AuthMode = "login" | "register" | "forgot" | "reset"

export const LoginFormSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
  password: z.string().min(6, "Hasło musi mieć minimum 6 znaków."),
})

export const RegisterFormSchema = z.object({
  first_name: z.string().trim().min(1, "Podaj imię."),
  last_name: z.string().trim().min(1, "Podaj nazwisko."),
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
  password: z.string().min(6, "Hasło musi mieć minimum 6 znaków."),
  phone: z.string().trim().max(32, "Numer telefonu jest zbyt długi.").optional(),
})

export const ForgotPasswordSchema = z.object({
  email: z.string().trim().email("Podaj poprawny adres e-mail."),
})

export const ResetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Brak tokenu resetowania hasła."),
  password: z.string().min(6, "Nowe hasło musi mieć minimum 6 znaków."),
})

export function resolveInitialAuthMode(params: {
  resetToken?: string | null
  tab?: string | null
}): AuthMode {
  if (params.resetToken && params.resetToken.trim().length > 0) {
    return "reset"
  }
  const normalizedTab = (params.tab || "").trim().toLowerCase()
  if (normalizedTab === "register" || normalizedTab === "rejestracja") {
    return "register"
  }
  if (normalizedTab === "forgot" || normalizedTab === "odzyskiwanie") {
    return "forgot"
  }
  return "login"
}

export function validateAuthSubmission(
  mode: AuthMode,
  input: {
    email: string
    password: string
    newPassword: string
    resetToken: string
    firstName: string
    lastName: string
    phone?: string
  }
): { valid: true } | { valid: false; message: string } {
  if (mode === "forgot") {
    const parsed = ForgotPasswordSchema.safeParse({ email: input.email })
    if (!parsed.success) {
      return { valid: false, message: parsed.error.issues[0]?.message || "Podaj poprawny adres e-mail." }
    }
    return { valid: true }
  }

  if (mode === "reset") {
    const parsed = ResetPasswordSchema.safeParse({
      token: input.resetToken,
      password: input.newPassword,
    })
    if (!parsed.success) {
      return { valid: false, message: parsed.error.issues[0]?.message || "Sprawdź dane resetowania hasła." }
    }
    return { valid: true }
  }

  if (mode === "register") {
    const parsed = RegisterFormSchema.safeParse({
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      password: input.password,
      phone: input.phone?.trim() ? input.phone.trim() : undefined,
    })
    if (!parsed.success) {
      return { valid: false, message: parsed.error.issues[0]?.message || "Uzupełnij wymagane pola rejestracji." }
    }
    return { valid: true }
  }

  const parsed = LoginFormSchema.safeParse({
    email: input.email,
    password: input.password,
  })
  if (!parsed.success) {
    return { valid: false, message: parsed.error.issues[0]?.message || "Podaj poprawne dane logowania." }
  }
  return { valid: true }
}
