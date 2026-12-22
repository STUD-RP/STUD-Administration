import type { Association } from "@repo/models/Association"
import type { AuthState } from "@repo/models/AuthUser"
import type { LogDataSearchQuery } from "@repo/models/LogData"
import { getHasErrorCode } from "@repo/api-client"
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { useNavigate, useRouter } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useLogDataSearch } from "../../../../DataDisplay/LogData/useLogDataSearch.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { AssociationByIdUI } from "./AssociationByIdUI.tsx"
import type { AssociationTab } from "./associationTabs.ts"
import { getAssociationConflict } from "./getAssociationConflict.ts"

export interface AssociationByIdProps {
  associationId: Association["id"]
  currentTab: AssociationTab
  historySearch: LogDataSearchQuery
  auth: Pick<AuthState, "authorization">
}

export const AssociationById: React.FC<AssociationByIdProps> = (props) => {
  const { associationId, currentTab, historySearch, auth } = props
  const t = useTranslations()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const headers = { authorization: auth.authorization }

  const associationGetQuery = useSuspenseQuery(
    apiClientQuery.association.get.queryOptions({
      input: { headers, params: { id: associationId } },
    }),
  )
  const history = useLogDataSearch({
    scope: { entityTable: "Association", entityId: associationId },
    search: historySearch,
    auth,
    isEnabled: currentTab === "history",
  })
  const associationUpdateMutation = useMutation(apiClientQuery.association.update.mutationOptions())

  return (
    <>
      <Header title={associationGetQuery.data.name} />
      <AssociationByIdUI
        association={associationGetQuery.data}
        conflict={getAssociationConflict({
          error: associationUpdateMutation.error,
          association: associationUpdateMutation.variables?.body,
        })}
        history={history}
        currentTab={currentTab}
        onTabChange={async (tab) => {
          await navigate({
            to: ".",
            search: (previous) => {
              return { ...previous, tab }
            },
            replace: true,
          })
        }}
        onSave={async (association) => {
          return await handleAsync({
            success: t("Association.update.success"),
            error: (error) => {
              return getHasErrorCode(error, "CONFLICT") ? t("Association.conflict") : undefined
            },
            handle: async () => {
              await associationUpdateMutation.mutateAsync({
                headers,
                params: { id: associationId },
                body: association,
              })
              await Promise.all([
                queryClient.invalidateQueries({ queryKey: apiClientQuery.association.key() }),
                queryClient.invalidateQueries({ queryKey: apiClientQuery.user.key() }),
              ])
              await router.invalidate()
            },
          })
        }}
      />
    </>
  )
}
