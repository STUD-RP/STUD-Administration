import crypto from "node:crypto"
import { ORPCError } from "@orpc/server"
import { USER_INVITATION_TOKEN_DURATION } from "@repo/models/AuthUser"
import { emailBase } from "@repo/models/Email"
import { TimezoneListedZod } from "@repo/models/I18n"
import { calculateDate } from "@repo/utils/date"
import { cancelEmailPendingChanges } from "../../../domain/AuthUser/cancelEmailPendingChanges.ts"
import { insertLogDataCreate } from "../../../domain/LogData/insertLogDataCreate.ts"
import { SendEmailJob } from "../../../jobs/SendEmailJob.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { queueAdapter } from "../../../tools/queue.ts"
import { lockAssociations } from "../lockAssociations.ts"

export const userCreateRouter = authenticatedProcedure.user.create.handler(
  async ({ input, context }) => {
    const { displayName, email, role } = input.body
    const authenticatedUserId = context.auth.authJWT.userId
    const passwordResetToken = crypto.randomUUIDv7()
    const passwordResetTokenExpirationDate = calculateDate({
      date: new Date(context.now),
      duration: USER_INVITATION_TOKEN_DURATION,
    })

    return await database.transaction().execute(async (transaction) => {
      const usersLocked = await transaction
        .selectFrom("User")
        .select(["User.id", "User.role", "User.i18nLocale", "User.timezone"])
        .where((expression) => {
          return expression.or([
            expression("User.id", "=", authenticatedUserId),
            expression("User.emailPending", "=", email),
          ])
        })
        .orderBy("User.id", "asc")
        .forUpdate()
        .execute()

      const authenticatedUser = usersLocked.find((userLocked) => {
        return userLocked.id === authenticatedUserId
      })
      if (authenticatedUser?.role !== "superAdministrator") {
        throw new ORPCError("FORBIDDEN", {
          message: 'Only a "superAdministrator" creates users.',
        })
      }

      const associations = await lockAssociations({
        transaction,
        associationIds: input.body.associationIds,
      })

      await cancelEmailPendingChanges({ transaction, email })

      const userCreated = await transaction
        .insertInto("User")
        .values({
          displayName,
          email,
          role,
          i18nLocale: authenticatedUser.i18nLocale,
          timezone: TimezoneListedZod.parse(authenticatedUser.timezone),
          passwordResetToken,
          passwordResetTokenExpirationDate,
        })
        .onConflict((conflict) => {
          return conflict.column("email").doNothing()
        })
        .returning(["User.id", "User.displayName", "User.i18nLocale", "User.timezone"])
        .executeTakeFirst()
      if (userCreated == null) {
        throw new ORPCError("CONFLICT", {
          message: "The provided email is already in use.",
        })
      }

      if (associations.length > 0) {
        await transaction
          .insertInto("UserAssociation")
          .values(
            associations.map((association) => {
              return { userId: userCreated.id, associationId: association.id }
            }),
          )
          .executeTakeFirst()
      }

      await insertLogDataCreate({
        transaction,
        table: "User",
        entityId: userCreated.id,
        modifiedBy: authenticatedUserId,
      })

      await SendEmailJob.dispatch({
        type: "AuthInvitation",
        input: {
          ...emailBase(userCreated),
          userDisplayName: userCreated.displayName,
          passwordResetToken,
          durationAmount: USER_INVITATION_TOKEN_DURATION.amount,
          durationUnit: USER_INVITATION_TOKEN_DURATION.unit,
        },
        toEmail: email,
        userId: userCreated.id,
      }).with(queueAdapter(transaction))

      return { id: userCreated.id }
    })
  },
)
