import type { Timezone, TimezoneListed } from "@repo/models/I18n"
import type { OverrideStrict } from "@repo/utils/type"
import type { ColumnType } from "kysely"
import type * as UAParser from "ua-parser-js"
import type { DB, User, UserAccountSession } from "./codegen.ts"

export type Database = OverrideStrict<
  DB,
  {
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
