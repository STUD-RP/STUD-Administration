import type { Timezone, TimezoneListed } from "@repo/models/I18n"
import type { LogDataTable } from "@repo/models/LogData"
import type { OverrideStrict } from "@repo/utils/type"
import type { ColumnType } from "kysely"
import type { DB, LogData, User } from "./codegen.ts"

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
  }
>

export type DatabaseTable = keyof Database
