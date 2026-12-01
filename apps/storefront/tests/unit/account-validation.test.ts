import test from "node:test"
import assert from "node:assert/strict"
import { resolveInitialAuthMode, validateAuthSubmission } from "../../src/modules/account/validation"

test("resolveInitialAuthMode prioritizes resetToken, then tab query param, else login", () => {
  assert.equal(resolveInitialAuthMode({ resetToken: "tok_123", tab: "register" }), "reset")
  assert.equal(resolveInitialAuthMode({ resetToken: "", tab: "register" }), "register")
  assert.equal(resolveInitialAuthMode({ resetToken: null, tab: "rejestracja" }), "register")
  assert.equal(resolveInitialAuthMode({ resetToken: null, tab: "forgot" }), "forgot")
  assert.equal(resolveInitialAuthMode({ resetToken: null, tab: null }), "login")
})

test("validateAuthSubmission enforces email and min password length for login", () => {
  const badEmail = validateAuthSubmission("login", {
    email: "not-an-email",
    password: "Password123!",
    newPassword: "",
    resetToken: "",
    firstName: "",
    lastName: "",
  })
  assert.equal(badEmail.valid, false)

  const shortPassword = validateAuthSubmission("login", {
    email: "klient@example.com",
    password: "123",
    newPassword: "",
    resetToken: "",
    firstName: "",
    lastName: "",
  })
  assert.equal(shortPassword.valid, false)

  const ok = validateAuthSubmission("login", {
    email: "klient@example.com",
    password: "Password123!",
    newPassword: "",
    resetToken: "",
    firstName: "",
    lastName: "",
  })
  assert.equal(ok.valid, true)
})

test("validateAuthSubmission requires first and last name during registration", () => {
  const missingNames = validateAuthSubmission("register", {
    email: "klient@example.com",
    password: "Password123!",
    newPassword: "",
    resetToken: "",
    firstName: "",
    lastName: "Nowak",
  })
  assert.equal(missingNames.valid, false)

  const validReg = validateAuthSubmission("register", {
    email: "klient@example.com",
    password: "Password123!",
    newPassword: "",
    resetToken: "",
    firstName: "Jan",
    lastName: "Nowak",
    phone: "+48500600700",
  })
  assert.equal(validReg.valid, true)
})

test("validateAuthSubmission validates forgot and reset password modes", () => {
  assert.equal(
    validateAuthSubmission("forgot", {
      email: "invalid",
      password: "",
      newPassword: "",
      resetToken: "",
      firstName: "",
      lastName: "",
    }).valid,
    false
  )
  assert.equal(
    validateAuthSubmission("reset", {
      email: "",
      password: "",
      newPassword: "NewPassword123!",
      resetToken: "",
      firstName: "",
      lastName: "",
    }).valid,
    false
  )
  assert.equal(
    validateAuthSubmission("reset", {
      email: "",
      password: "",
      newPassword: "NewPassword123!",
      resetToken: "reset_tok_abc",
      firstName: "",
      lastName: "",
    }).valid,
    true
  )
})
