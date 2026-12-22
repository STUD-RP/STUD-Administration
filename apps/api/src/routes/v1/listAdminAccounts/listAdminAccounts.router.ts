import { getAdminAccountV1 } from "@repo/models/AuthUserV1"
import { keycloakClient } from "../../../tools/keycloakClient/index.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const listAdminAccountsRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .listAdminAccounts.handler(async ({ input }) => {
    const { slug } = await getAssociationBySlug(input.params.association)
    const boardMembers = await keycloakClient.current.getBoardMembers(slug)
    return boardMembers.map((boardMember) => {
      return getAdminAccountV1(boardMember)
    })
  })
