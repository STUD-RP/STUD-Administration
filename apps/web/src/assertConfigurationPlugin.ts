import { assertProductionVariables } from "@repo/utils/configuration"
import { definePlugin } from "nitro"

export default definePlugin(() => {
  assertProductionVariables(["WEB_URL", "KEYCLOAK_URL", "API_INTERNAL_URL"])
})
