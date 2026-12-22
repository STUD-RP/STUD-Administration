import { deduplicate } from "@repo/utils/array"
import * as z from "zod"
import type { User } from "./AuthUser.ts"
import { UserCreateZodObject, UserZod } from "./AuthUser.ts"
import type { Email } from "./Entity.ts"
import { BooleanZod, EmailZod } from "./Entity.ts"

/**
 * The contract between the services decides every shape of this file.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml
 */
export const StaffRolesV1Zod = z
  .array(z.enum(["BUREAU"]))
  .min(1)
  .refine((roles) => {
    return deduplicate(roles).length === roles.length
  }, "Must not contain duplicates.")

export const AdminAccountV1ZodObject = z.object({
  accountId: UserZod.id,
  email: EmailZod,
  name: z.string(),
  roles: StaffRolesV1Zod,
  active: BooleanZod,
})
export type AdminAccountV1 = z.infer<typeof AdminAccountV1ZodObject>

export interface GetAdminAccountV1Input extends Pick<User, "id" | "displayName"> {
  email: Email
  isEnabled: boolean
}

export const getAdminAccountV1 = (input: GetAdminAccountV1Input): AdminAccountV1 => {
  const { id, displayName, email, isEnabled } = input
  return { accountId: id, email, name: displayName, roles: ["BUREAU"], active: isEnabled }
}

export const AdminAccountCreateV1ZodObject = UserCreateZodObject.omit({
  associationIds: true,
}).extend({ roles: StaffRolesV1Zod })
export type AdminAccountCreateV1 = z.infer<typeof AdminAccountCreateV1ZodObject>
