import { database } from "../../../tools/database/database.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"

export const authUpdateThemeRouter = authenticatedProcedure.auth.updateTheme.handler(
  async ({ context, input }) => {
    await database
      .updateTable("User")
      .set({ theme: input.body.theme })
      .where("User.id", "=", context.auth.authJWT.userId)
      .executeTakeFirst()
  },
)
