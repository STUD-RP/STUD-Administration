import { deduplicate } from "@repo/utils/array"
import type { CalendarDay } from "@repo/utils/date"
import {
  CALENDAR_DAY_LAST_YEAR,
  COMMON_ERA_FIRST_YEAR,
  DURATION_UNITS,
  MONTHS_PER_YEAR,
  parseCalendarDay,
} from "@repo/utils/date"
import { sortCompare } from "@repo/utils/math"
import type { Primitive } from "@repo/utils/type"
import * as z from "zod"

export const DurationUnitZod = z.enum(DURATION_UNITS)

export const CalendarDayZod = z.string().transform((value, context): CalendarDay => {
  const calendarDay = parseCalendarDay(value)
  if (calendarDay == null) {
    context.addIssue({ code: "custom", message: 'Must be an existing day formatted "YYYY-MM-DD".' })
    return z.NEVER
  }
  return calendarDay
})

export const MonthYearZod = {
  year: z.coerce.number<number>().int().min(COMMON_ERA_FIRST_YEAR).max(CALENDAR_DAY_LAST_YEAR),
  month: z.int().min(1).max(MONTHS_PER_YEAR),
}

export const EntityZod = {
  id: z.uuid().toLowerCase(),
}
export const EntityZodObject = z.object(EntityZod)
export type Entity = z.infer<typeof EntityZodObject>

export const StringEmptyToNullZod = z.codec(z.literal(""), z.null(), {
  decode: () => {
    return null
  },
  encode: (): "" => {
    return ""
  },
})

/**
 * A text without the NUL character, that the database refuses.
 */
export const TextZod = z
  .string()
  .trim()
  .refine((value) => {
    return !value.includes("\0")
  }, "Must not contain a NUL character.")

export const BooleanZod = z.union([z.boolean(), z.stringbool()])

export const SearchQueryZod = z
  .union([StringEmptyToNullZod, z.coerce.string<string>().pipe(TextZod.min(1))])
  .nullish()
export type SearchQuery = z.infer<typeof SearchQueryZod>

export const EMAIL_MAX_LENGTH = 255
export const EmailZod = z.string().trim().max(EMAIL_MAX_LENGTH).toLowerCase().check(z.email())
export type Email = z.infer<typeof EmailZod>

export const WEB_URL_MAX_LENGTH = 10_000

const normalizeWebURL = (url: string): string => {
  const normalizedURL = URL.parse(url)?.href ?? url
  const isTrailingSlashAdded = normalizedURL.endsWith("/") && !url.endsWith("/")
  if (isTrailingSlashAdded) {
    return normalizedURL.slice(0, -1)
  }
  return normalizedURL
}

/**
 * @see https://zod.dev/api?id=urls
 */
export const WebURLZod = z
  .url({
    protocol: /^https?$/u,
  })
  .trim()
  .overwrite(normalizeWebURL)
  .max(WEB_URL_MAX_LENGTH)
export type WebURL = z.infer<typeof WebURLZod>

export const getDefaultCatchZod = <T extends z.ZodType>(
  schema: T,
  defaultValue: Exclude<z.output<T>, undefined>,
): z.ZodCatch<z.ZodDefault<T>> => {
  return schema.default(defaultValue).catch(defaultValue)
}

export const PAGINATION_PER_PAGE_DEFAULT = 100
export const PAGINATION_PER_PAGE_MAX = 100
export const PaginationInputZod = {
  page: z.coerce.number<number>().int().min(1).default(1),
  perPage: z.coerce
    .number<number>()
    .int()
    .min(1)
    .max(PAGINATION_PER_PAGE_MAX)
    .default(PAGINATION_PER_PAGE_DEFAULT),
}
export const PaginationInputZodObject = z.object(PaginationInputZod)
export type PaginationInput = z.infer<typeof PaginationInputZodObject>

export const PaginationInformationZod = {
  page: PaginationInputZod.page,
  totalItems: z.number().int().min(0),
  itemsPerPage: PaginationInputZod.perPage,
  itemsLength: z.number().int().min(0),
}
export const PaginationInformationZodObject = z.object(PaginationInformationZod)
export type PaginationInformation = z.infer<typeof PaginationInformationZodObject>

export const calculatePaginationOffset = (input: PaginationInput): number => {
  return (input.page - 1) * input.perPage
}

export const calculateRowNumberFromIndex = (
  input: Pick<PaginationInformation, "page" | "itemsPerPage"> & {
    index: number
  },
): number => {
  return input.index + 1 + (input.page - 1) * input.itemsPerPage
}

export interface DataWithPagination<Items extends unknown[]> {
  items: Items
  totalItems: PaginationInformation["totalItems"]
  perPage: PaginationInformation["itemsPerPage"]
}

export const SORT_DIRECTION_VALUES = ["asc", "desc"] as const
export type SortDirection = (typeof SORT_DIRECTION_VALUES)[number]
export const SortDirectionZod = z.enum(SORT_DIRECTION_VALUES)
export const SORT_DIRECTION_DEFAULT = "asc" satisfies SortDirection

export const SORT_BY_TIE_BREAKER = "id" satisfies keyof Entity

export const getSortZod = <const SortableFields extends readonly [string, ...string[]]>(
  sortableFields: SortableFields,
  defaultSortBy: SortableFields[number],
  defaultSortDirection: SortDirection = SORT_DIRECTION_DEFAULT,
): {
  sortBy: z.ZodCatch<z.ZodDefault<z.ZodEnum<{ [Key in SortableFields[number]]: Key }>>>
  sortDirection: z.ZodCatch<z.ZodDefault<typeof SortDirectionZod>>
} => {
  return {
    sortBy: getDefaultCatchZod(z.enum(sortableFields), defaultSortBy),
    sortDirection: getDefaultCatchZod(SortDirectionZod, defaultSortDirection),
  }
}

export const getGroupByZod = <const GroupableFields extends readonly [string, ...string[]]>(
  groupableFields: GroupableFields,
  defaultGroupBy: GroupableFields[number] | null = null,
): z.ZodCatch<
  z.ZodDefault<z.ZodType<GroupableFields[number] | null, string | null | undefined>>
> => {
  const schema = z
    .union([StringEmptyToNullZod, z.enum(groupableFields)])
    .nullable() as unknown as z.ZodType<GroupableFields[number] | null, string | null | undefined>
  return getDefaultCatchZod(schema, defaultGroupBy)
}

/**
 * Canonical form of a set: deduplicated and sorted, so the same values always read the same way.
 */
export const getCanonicalSet = <Value extends Primitive>(values: readonly Value[]): Value[] => {
  return deduplicate(values).toSorted(sortCompare)
}

type FilterValuesZod<T extends z.ZodType<Primitive>> = z.ZodPipe<
  z.ZodCatch<
    z.ZodUnion<
      readonly [
        typeof StringEmptyToNullZod,
        z.ZodArray<z.ZodCatch<z.ZodNullable<T>>>,
        z.ZodCatch<z.ZodNullable<T>>,
      ]
    >
  >,
  z.ZodTransform<
    Array<NonNullable<z.output<T>>> | null,
    Array<z.output<T> | null> | z.output<T> | null
  >
>

const getFilterValuesZod = <T extends z.ZodType<Primitive>>(schema: T): FilterValuesZod<T> => {
  const filterValueZod = schema.nullable().catch(null)
  return z
    .union([StringEmptyToNullZod, z.array(filterValueZod), filterValueZod])
    .catch(null)
    .transform((input): Array<NonNullable<z.output<T>>> | null => {
      const values = Array.isArray(input) ? input : [input]
      const filterValues = values.filter((value): value is NonNullable<z.output<T>> => {
        return value != null
      })
      const canonicalFilterValues = getCanonicalSet(filterValues)
      return canonicalFilterValues.length <= 0 ? null : canonicalFilterValues
    })
}

/**
 * Builds a multi-valued search filter that never rejects the whole request: an invalid value is dropped, the valid ones kept.
 *
 * Each value catches its own failure instead of the filter accepting anything, so the input JSON Schema still describes the values a filter takes. An empty value reads as no filter, the way the query string carries a cleared filter whose default is not empty.
 */
export const getFilterArrayZod = <T extends z.ZodType<Primitive>>(
  schema: T,
): z.ZodCatch<z.ZodDefault<FilterValuesZod<T>>> => {
  return getDefaultCatchZod(getFilterValuesZod(schema), null)
}

/** One bound of a day-range filter. Unparsable falls back to no bound, see {@link getFilterArrayZod}. */
export const getCalendarDayFilterZod = (): z.ZodCatch<
  z.ZodDefault<z.ZodNullable<typeof CalendarDayZod>>
> => {
  return getDefaultCatchZod(CalendarDayZod.nullable(), null)
}

/**
 * First value is the first day, second value is the last day, both included. `null` leaves that side open.
 */
export type CalendarDayRange = [CalendarDay | null, CalendarDay | null]
