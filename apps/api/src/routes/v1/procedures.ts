import type { Middleware, Meta } from "@orpc/server"
import { implement, ORPCError } from "@orpc/server"
import type { Entity } from "@repo/models/Entity"
import * as z from "zod"
import { v1Contract } from "./contract.ts"
import type { Caller } from "./getCaller.ts"
import type { Access } from "./getHasAccess.ts"
import { getHasAccess } from "./getHasAccess.ts"

export interface V1Context {
  now: Date

  /** Identifies the request in the logs of every service. */
  requestId: Entity["id"]

  /** `null` for an event, that the gateway signs instead of identifying a caller. */
  caller: Caller | null
}

export const v1Procedure = implement(v1Contract).$context<V1Context>()

const AssociationInputZodObject = z.object({ params: z.object({ association: z.string() }) })

const getAssociationFromInput = (input: unknown): string | null => {
  return AssociationInputZodObject.safeParse(input).data?.params.association ?? null
}

/**
 * Runs before the request is validated, so a caller without access learns nothing more.
 */
export const requireAccess = (
  ...accesses: Access[]
): Middleware<V1Context, { caller: Caller }, unknown, unknown, {}, Meta> => {
  return async ({ context, next }, input) => {
    const { caller } = context
    const association = getAssociationFromInput(input)
    const isAllowed =
      caller != null &&
      accesses.some((access) => {
        return getHasAccess({ caller, access, association })
      })
    if (!isAllowed) {
      throw new ORPCError("FORBIDDEN", {
        message: `This route requires one of: "${accesses.join('", "')}".`,
      })
    }
    return await next({ context: { caller } })
  }
}

export const requireSignature: Middleware<V1Context, {}, unknown, unknown, {}, Meta> = async ({
  context,
  next,
}) => {
  if (context.caller != null) {
    throw new ORPCError("FORBIDDEN", { message: "This route requires a signed event." })
  }
  return await next()
}
