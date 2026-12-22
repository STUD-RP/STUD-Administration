import { getDefaultCatchZod } from "@repo/models/Entity"
import * as z from "zod"

export const USER_TABS = ["general", "history"] as const
export type UserTab = (typeof USER_TABS)[number]

export const USER_TAB_DEFAULT = "general" satisfies UserTab

export const UserTabZod = getDefaultCatchZod(z.enum(USER_TABS), USER_TAB_DEFAULT)
