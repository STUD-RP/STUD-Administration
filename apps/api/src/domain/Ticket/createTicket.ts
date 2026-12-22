import { ORPCError } from "@orpc/server"
import type { Association } from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { TicketAuthor, TicketCreate, TicketCreateOutput } from "@repo/models/Ticket"
import type { Expression, SqlBool, Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { insertLogDataCreate } from "../LogData/insertLogDataCreate.ts"

export interface CreateTicketInput {
  transaction: Transaction<Database>
  associationId: Association["id"]

  /** Which associations the author opens a ticket for, `null` when they do for every one. */
  associationCondition: Expression<SqlBool> | null
  ticket: TicketCreate
  authorId: TicketAuthor["id"]
  modifiedBy: User["id"] | null
  now: Date
}

export const createTicket = async (input: CreateTicketInput): Promise<TicketCreateOutput> => {
  const { transaction, associationId, associationCondition, ticket, authorId, modifiedBy, now } =
    input
  const { subject, category, priority, message } = ticket

  let associationQuery = transaction
    .selectFrom("Association")
    .select("Association.id")
    .where("Association.id", "=", associationId)
    .forKeyShare()
  if (associationCondition != null) {
    associationQuery = associationQuery.where(associationCondition)
  }
  const association = await associationQuery.executeTakeFirst()
  if (association == null) {
    throw new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
  }

  const { id } = await transaction
    .insertInto("Ticket")
    .values({ associationId, subject, category, priority, authorId, createdAt: now })
    .returning("Ticket.id")
    .executeTakeFirstOrThrow()
  await transaction
    .insertInto("TicketMessage")
    .values({ ticketId: id, authorId, body: message, sentAt: now })
    .executeTakeFirst()
  await insertLogDataCreate({ transaction, table: "Ticket", entityId: id, modifiedBy })
  return { id }
}
