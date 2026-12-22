import type { Timezone, TimezoneListed } from "@repo/models/I18n"
import type { LogDataTable } from "@repo/models/LogData"
import type { OverrideStrict } from "@repo/utils/type"
import type { ColumnType } from "kysely"
import type * as UAParser from "ua-parser-js"
import type { DB, LogData, User, UserAccountSession } from "./codegen.ts"

export type Database = OverrideStrict<
  DB,
  {
    LogData: OverrideStrict<
      LogData,
      {
        table: LogDataTable
      }
    >
    User: OverrideStrict<
      User,
      {
        timezone: ColumnType<Timezone, TimezoneListed | undefined, TimezoneListed>
      }
    >
    UserAccountSession: OverrideStrict<
      UserAccountSession,
      {
        information: UAParser.IResult | null
      }
    >
  }
>

export type DatabaseTable = keyof Database
