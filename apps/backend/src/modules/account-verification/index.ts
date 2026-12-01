import { Module } from "@medusajs/framework/utils"
import AccountVerificationModuleService from "./service"

export const ACCOUNT_VERIFICATION_MODULE = "accountVerification"

export default Module(ACCOUNT_VERIFICATION_MODULE, {
  service: AccountVerificationModuleService,
})
