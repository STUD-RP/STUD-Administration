import { getDefaultCatchZod } from "@repo/models/Entity"
import * as z from "zod"

export const ASSOCIATION_TABS = [
  "general",
  "summary",
  "subscription",
  "bankSettings",
  "history",
] as const
export type AssociationTab = (typeof ASSOCIATION_TABS)[number]

export const ASSOCIATION_TAB_DEFAULT = "general" satisfies AssociationTab

export const AssociationTabZod = getDefaultCatchZod(
  z.enum(ASSOCIATION_TABS),
  ASSOCIATION_TAB_DEFAULT,
)
