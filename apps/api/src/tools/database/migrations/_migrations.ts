import type { Migration } from "kysely/migration"
import * as m1794304800000_init from "./1794304800000_init.ts"
import * as m1796728345430_user_role_association from "./1796728345430_user_role_association.ts"
import * as m1796804030733_association_settings from "./1796804030733_association_settings.ts"
import * as m1797932321599_user_theme from "./1797932321599_user_theme.ts"

export const MIGRATIONS: Record<string, Migration> = {
  "1794304800000_init": m1794304800000_init,
  "1796728345430_user_role_association": m1796728345430_user_role_association,
  "1796804030733_association_settings": m1796804030733_association_settings,
  "1797932321599_user_theme": m1797932321599_user_theme,
}
