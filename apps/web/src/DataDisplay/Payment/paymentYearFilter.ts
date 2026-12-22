import { getDefaultCatchZod, MonthYearZod } from "@repo/models/Entity"
import type * as z from "zod"

/** `null` follows the current year. */
export const PaymentYearFilterZod = getDefaultCatchZod(MonthYearZod.year.nullable(), null)
export type PaymentYearFilter = z.infer<typeof PaymentYearFilterZod>
