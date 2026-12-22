import { database } from "../../../tools/database/database.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { updateUserPreferences } from "../updateUserPreferences.ts"

export const authUpdateThemeRouter = authenticatedProcedure.auth.updateTheme.handler(
  async ({ context, input }) => {
    await database.transaction().execute(async (transaction) => {
      await updateUserPreferences({
        transaction,
        userId: context.auth.authJWT.userId,
        preferences: { theme: input.body.theme },
      })
    })
  },
)
