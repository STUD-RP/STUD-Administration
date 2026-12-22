import { HandleEventJob } from "../../../jobs/HandleEventJob.ts"
import { database } from "../../../tools/database/database.ts"
import { queueAdapter } from "../../../tools/queueAdapter.ts"
import { requireSignature, v1Procedure } from "../procedures.ts"

export const receiveAdminEventRouter = v1Procedure
  .use(requireSignature)
  .receiveAdminEvent.handler(async ({ input, context }) => {
    const { id, type } = input.body

    return await database.transaction().execute(async (transaction) => {
      const eventReceived = await transaction
        .insertInto("EventReceived")
        .values({ id, type, receivedAt: context.now })
        .onConflict((conflict) => {
          return conflict.column("id").doNothing()
        })
        .returning("EventReceived.id")
        .executeTakeFirst()
      if (eventReceived == null) {
        return { received: true, duplicate: true }
      }
      await HandleEventJob.dispatch(input.body).with(queueAdapter(transaction))
      return { received: true, duplicate: false }
    })
  })
