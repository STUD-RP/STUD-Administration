import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { getBankSettingsMasked } from "../getBankSettingsMasked.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const getBankSettingsRouter = v1Procedure
  .use(requireAccess("STUDRP_ADMIN"))
  .getBankSettings.handler(async ({ input }) => {
    const { id } = await getAssociationBySlug(input.params.association)
    return await getBankSettingsMasked(id)
  })
