import * as z from "zod"
import type {
  Association,
  AssociationAddress,
  AssociationBankAccount,
  AssociationSumupAccount,
  AssociationSumupApiKey,
} from "./Association.ts"
import { maskIBAN } from "./Association.ts"
import type { User } from "./AuthUser.ts"
import { UserZod } from "./AuthUser.ts"
import type { Email } from "./Entity.ts"
import {
  EntityZod,
  PAGINATION_PER_PAGE_DEFAULT,
  PaginationInformationZod,
  PaginationInputZod,
  SearchQueryZod,
  TextZod,
  getCalendarDayFilterZod,
  getDefaultCatchZod,
  getFilterArrayZod,
  getGroupByZod,
  getSortZod,
} from "./Entity.ts"
import type { Ticket } from "./Ticket.ts"

export const LOG_ACTIONS = ["create", "update"] as const
export type LogAction = (typeof LOG_ACTIONS)[number]
export const LogActionZod = z.enum(LOG_ACTIONS)

export const LOG_DATA_TABLES = ["Association", "User", "Ticket"] as const
export type LogDataTable = (typeof LOG_DATA_TABLES)[number]
export const LogDataTableZod = z.enum(LOG_DATA_TABLES)

export interface AssociationBankSettingsLogDataFields {
  bankAccountHolderName: AssociationBankAccount["holderName"]
  bankAccountIBAN: AssociationBankAccount["iban"] | null
  bankAccountBIC: AssociationBankAccount["bic"]
  sumupAccountMerchantCode: AssociationSumupAccount["merchantCode"] | null
  sumupAccountApiKey: AssociationSumupApiKey | null
}

const ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS_SET = {
  bankAccountHolderName: true,
  bankAccountIBAN: true,
  bankAccountBIC: true,
  sumupAccountMerchantCode: true,
  sumupAccountApiKey: true,
} as const satisfies Record<keyof AssociationBankSettingsLogDataFields, true>

/** Only a super administrator reads their history. */
export const ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS = Object.keys(
  ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS_SET,
)

/**
 * The fields the history records, by table. A secret is only ever recorded masked, see {@link LOG_DATA_MASKS}.
 */
export interface LogDataFields {
  Association: AssociationBankSettingsLogDataFields & {
    name: Association["name"]
    siret: Association["siret"]
    addressStreet: AssociationAddress["street"] | null
    addressZipCode: AssociationAddress["zipCode"] | null
    addressCity: AssociationAddress["city"] | null
    addressCountryISO: AssociationAddress["countryISO"] | null
    logoUrl: Association["logoUrl"]
    primaryColor: Association["primaryColor"]
    defaultVatRate: Association["defaultVatRate"]
    overdraftLimit: Association["overdraftLimit"]
    membershipFee: Association["membershipFee"]
    status: Association["status"]
    commissionRate: Association["commissionRate"]
    hostingFee: Association["hostingFee"]
  }
  User: Pick<
    User,
    "displayName" | "role" | "i18nLocale" | "timezone" | "timezoneAutoDetected" | "theme"
  > & {
    email: Email | null

    /** The names at the time of the change, sorted. */
    associations: Array<Association["name"]>
  }
  Ticket: Pick<Ticket, "status">
}

type LogDataMasks = {
  [Table in LogDataTable]: {
    [Field in keyof LogDataFields[Table]]?: (
      value: NonNullable<LogDataFields[Table][Field]>,
    ) => string
  }
}

const SECRET_MASKED = "********"

/** What the history records instead of the value of a sensitive field. */
export const LOG_DATA_MASKS: LogDataMasks = {
  Association: {
    bankAccountIBAN: maskIBAN,
    sumupAccountApiKey: () => {
      return SECRET_MASKED
    },
  },
  User: {},
  Ticket: {},
}

export const LogDataModifiedByZodObject = z.object({
  id: UserZod.id,
  displayName: UserZod.displayName,
})
export type LogDataModifiedBy = z.infer<typeof LogDataModifiedByZodObject>

export const LogDataZod = {
  id: EntityZod.id,
  table: LogDataTableZod,
  entityId: EntityZod.id,
  entityName: z.string().nullable(),
  action: LogActionZod,
  field: z.string().nullable(),
  oldValue: z.unknown(),
  newValue: z.unknown(),
  modifiedAt: z.coerce.date<Date>(),
  modifiedBy: LogDataModifiedByZodObject.nullable(),
}
export const LogDataZodObject = z.object(LogDataZod)
export type LogData = z.infer<typeof LogDataZodObject>

export const LogDataScopeZod = {
  entityTable: LogDataTableZod,
  entityId: EntityZod.id,
}
export const LogDataScopeZodObject = z.object(LogDataScopeZod)
export type LogDataScope = z.infer<typeof LogDataScopeZodObject>

export const LOG_DATA_SORTABLE_FIELDS = ["modifiedAt", "table", "action", "field"] as const
export type LogDataSortableField = (typeof LOG_DATA_SORTABLE_FIELDS)[number]

const { sortBy: LogDataSortByZod, sortDirection: LogDataSortDirectionZod } = getSortZod(
  LOG_DATA_SORTABLE_FIELDS,
  "modifiedAt",
  "desc",
)

export const LogDataSearchFiltersZod = {
  table: getFilterArrayZod(LogDataTableZod),
  action: getFilterArrayZod(LogActionZod),
  field: getFilterArrayZod(TextZod),
  modifiedBy: getFilterArrayZod(UserZod.id),
}
export const LogDataSearchFiltersZodObject = z.object(LogDataSearchFiltersZod)
export type LogDataSearchFilters = z.infer<typeof LogDataSearchFiltersZodObject>

export const LogDataSearchQueryZod = {
  query: getDefaultCatchZod(SearchQueryZod, null),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
  sortBy: LogDataSortByZod,
  sortDirection: LogDataSortDirectionZod,
  groupBy: getGroupByZod(LOG_DATA_SORTABLE_FIELDS),
  ...LogDataSearchFiltersZod,
  modifiedAtFrom: getCalendarDayFilterZod(),
  modifiedAtTo: getCalendarDayFilterZod(),
}
export const LogDataSearchQueryZodObject = z.object(LogDataSearchQueryZod)
export type LogDataSearchQuery = z.infer<typeof LogDataSearchQueryZodObject>

/** Without a scope, the history spans every entity the user manages. */
const LogDataScopeOptionalZod = {
  entityTable: LogDataScopeZod.entityTable.optional(),
  entityId: LogDataScopeZod.entityId.optional(),
}

const getIsLogDataScopeComplete = (scope: Partial<LogDataScope>): boolean => {
  return (scope.entityTable == null) === (scope.entityId == null)
}

const LOG_DATA_SCOPE_INCOMPLETE_ERROR = '"entityTable" and "entityId" go together.'

export const getLogDataScope = (scope: Partial<LogDataScope>): LogDataScope | null => {
  const { entityTable, entityId } = scope
  return entityTable == null || entityId == null ? null : { entityTable, entityId }
}

export const LogDataSearchInputZodObject = z
  .object({ ...LogDataScopeOptionalZod, ...LogDataSearchQueryZod })
  .refine(getIsLogDataScopeComplete, LOG_DATA_SCOPE_INCOMPLETE_ERROR)
export type LogDataSearchInput = z.infer<typeof LogDataSearchInputZodObject>

export const LogDataSearchOutputZodObject = z.object({
  items: z.array(LogDataZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,
})
export type LogDataSearchOutput = z.infer<typeof LogDataSearchOutputZodObject>

export const LogDataFilterValuesInputZodObject = z
  .object(LogDataScopeOptionalZod)
  .refine(getIsLogDataScopeComplete, LOG_DATA_SCOPE_INCOMPLETE_ERROR)

export type LogDataFilterValuesInput = z.infer<typeof LogDataFilterValuesInputZodObject>

export const LogDataFieldValueZodObject = z.object({
  table: LogDataTableZod,
  field: z.string(),
})
export type LogDataFieldValue = z.infer<typeof LogDataFieldValueZodObject>

export const LogDataFilterValuesZodObject = z.object({
  tables: z.array(LogDataTableZod),
  fields: z.array(LogDataFieldValueZodObject),
  modifiedBy: z.array(LogDataModifiedByZodObject),
})
export type LogDataFilterValues = z.infer<typeof LogDataFilterValuesZodObject>
