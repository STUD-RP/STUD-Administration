import { authGetContract } from "./auth.get/auth.get.contract.ts"
import { authSignInCompleteContract } from "./auth.signIn.complete/auth.signIn.complete.contract.ts"
import { authSignInStartContract } from "./auth.signIn.start/auth.signIn.start.contract.ts"
import { authSignOutContract } from "./auth.signOut/auth.signOut.contract.ts"
import { authUpdateI18nLocaleContract } from "./auth.updateI18nLocale/auth.updateI18nLocale.contract.ts"
import { authUpdateThemeContract } from "./auth.updateTheme/auth.updateTheme.contract.ts"
import { authUpdateTimezoneContract } from "./auth.updateTimezone/auth.updateTimezone.contract.ts"

export const authContract = {
  get: authGetContract,
  updateI18nLocale: authUpdateI18nLocaleContract,
  updateTimezone: authUpdateTimezoneContract,
  updateTheme: authUpdateThemeContract,
  signOut: authSignOutContract,
  signIn: {
    start: authSignInStartContract,
    complete: authSignInCompleteContract,
  },
}
