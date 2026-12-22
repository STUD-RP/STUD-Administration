import { database } from "../../../tools/database/database.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { updateUserPreferences } from "../updateUserPreferences.ts"

export const authUpdateI18nLocaleRouter = authenticatedProcedure.auth.updateI18nLocale.handler(
  async ({ context, input }) => {
    await database.transaction().execute(async (transaction) => {
      await updateUserPreferences({
        transaction,
        userId: context.auth.authJWT.userId,
        preferences: { i18nLocale: input.body.i18nLocale },
      })
    })
  },
)
