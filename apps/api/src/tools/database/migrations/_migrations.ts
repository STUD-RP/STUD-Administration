import type { Migration } from "kysely/migration"
import * as m1794304800000_init from "./1794304800000_init.ts"
import * as m1796728345430_user_role_association from "./1796728345430_user_role_association.ts"
import * as m1796804030733_association_settings from "./1796804030733_association_settings.ts"
import * as m1797932321599_user_theme from "./1797932321599_user_theme.ts"
import * as m1797934103838_log_data from "./1797934103838_log_data.ts"
import * as m1797935009586_log_data_modified_at_index from "./1797935009586_log_data_modified_at_index.ts"
import * as m1797937296322_queue_tables from "./1797937296322_queue_tables.ts"
import * as m1797937507882_association_contract_settings from "./1797937507882_association_contract_settings.ts"
import * as m1797939305449_association_created_at from "./1797939305449_association_created_at.ts"
import * as m1797939949009_event_received from "./1797939949009_event_received.ts"
import * as m1797940135862_keycloak_user_session from "./1797940135862_keycloak_user_session.ts"
import * as m1797941119171_association_published_at from "./1797941119171_association_published_at.ts"
import * as m1797941711137_payment from "./1797941711137_payment.ts"
import * as m1797941731137_accounting_entry from "./1797941731137_accounting_entry.ts"
import * as m1797943000000_ticket from "./1797943000000_ticket.ts"

export const MIGRATIONS: Record<string, Migration> = {
  "1794304800000_init": m1794304800000_init,
  "1796728345430_user_role_association": m1796728345430_user_role_association,
  "1796804030733_association_settings": m1796804030733_association_settings,
  "1797932321599_user_theme": m1797932321599_user_theme,
  "1797934103838_log_data": m1797934103838_log_data,
  "1797935009586_log_data_modified_at_index": m1797935009586_log_data_modified_at_index,
  "1797937296322_queue_tables": m1797937296322_queue_tables,
  "1797937507882_association_contract_settings": m1797937507882_association_contract_settings,
  "1797939305449_association_created_at": m1797939305449_association_created_at,
  "1797939949009_event_received": m1797939949009_event_received,
  "1797940135862_keycloak_user_session": m1797940135862_keycloak_user_session,
  "1797941119171_association_published_at": m1797941119171_association_published_at,
  "1797941711137_payment": m1797941711137_payment,
  "1797941731137_accounting_entry": m1797941731137_accounting_entry,
  "1797943000000_ticket": m1797943000000_ticket,
}
