import { authGetRouter } from "./auth.get/auth.get.router.ts"
import { authSignInCompleteRouter } from "./auth.signIn.complete/auth.signIn.complete.router.ts"
import { authSignInStartRouter } from "./auth.signIn.start/auth.signIn.start.router.ts"
import { authSignOutRouter } from "./auth.signOut/auth.signOut.router.ts"
import { authUpdateI18nLocaleRouter } from "./auth.updateI18nLocale/auth.updateI18nLocale.router.ts"
import { authUpdateThemeRouter } from "./auth.updateTheme/auth.updateTheme.router.ts"
import { authUpdateTimezoneRouter } from "./auth.updateTimezone/auth.updateTimezone.router.ts"

export const authRouter = {
  get: authGetRouter,
  updateI18nLocale: authUpdateI18nLocaleRouter,
  updateTimezone: authUpdateTimezoneRouter,
  updateTheme: authUpdateThemeRouter,
  signOut: authSignOutRouter,
  signIn: {
    start: authSignInStartRouter,
    complete: authSignInCompleteRouter,
  },
}
