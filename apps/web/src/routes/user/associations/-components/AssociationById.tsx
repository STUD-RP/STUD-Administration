import type { Association } from "@repo/models/Association"
import type { AuthState } from "@repo/models/AuthUser"
import type { LogDataSearchQuery } from "@repo/models/LogData"
import { getHasErrorCode } from "@repo/api-client"
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { useNavigate, useRouter } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useLogDataSearch } from "../../../../DataDisplay/LogData/useLogDataSearch.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { AssociationByIdUI } from "./AssociationByIdUI.tsx"
import type { AssociationTab } from "./associationTabs.ts"
import { getAssociationConflict } from "./getAssociationConflict.ts"
import type { AssociationSummarySearch } from "./useAssociationSummary.ts"
import { useAssociationSummary } from "./useAssociationSummary.ts"

export interface AssociationByIdProps {
  associationId: Association["id"]
  currentTab: AssociationTab
  summarySearch: AssociationSummarySearch
  historySearch: LogDataSearchQuery
  auth: Pick<AuthState, "authorization" | "user">
}

export const AssociationById: React.FC<AssociationByIdProps> = (props) => {
  const { associationId, currentTab, summarySearch, historySearch, auth } = props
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
  const bankSettingsGetQuery = useQuery(
    apiClientQuery.association.getBankSettings.queryOptions({
      input: { headers, params: { id: associationId } },
      enabled: currentTab === "bankSettings" && auth.user.role === "superAdministrator",
    }),
  )
  const summary = useAssociationSummary({
    associationId,
    search: summarySearch,
    auth,
    isEnabled: currentTab === "summary",
  })
  const history = useLogDataSearch({
    scope: { entityTable: "Association", entityId: associationId },
    search: historySearch,
    auth,
    isEnabled: currentTab === "history",
  })
  const associationUpdateMutation = useMutation(apiClientQuery.association.update.mutationOptions())
  const subscriptionUpdateMutation = useMutation(
    apiClientQuery.association.updateSubscription.mutationOptions(),
  )
  const bankSettingsUpdateMutation = useMutation(
    apiClientQuery.association.updateBankSettings.mutationOptions(),
  )

  const refreshAssociation = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: apiClientQuery.association.key() })
    await router.invalidate()
  }

  return (
    <>
      <Header title={associationGetQuery.data.name} />
      <AssociationByIdUI
        association={associationGetQuery.data}
        conflict={getAssociationConflict({
          error: associationUpdateMutation.error,
          association: associationUpdateMutation.variables?.body,
        })}
        summary={summary}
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
        bankSettings={bankSettingsGetQuery.data}
        isBankSettingsError={bankSettingsGetQuery.isError}
        authenticatedUser={auth.user}
        onSubscriptionSave={async (subscription) => {
          return await handleAsync({
            success: t("Association.subscription.updated"),
            handle: async () => {
              await subscriptionUpdateMutation.mutateAsync({
                headers,
                params: { id: associationId },
                body: subscription,
              })
              await refreshAssociation()
            },
          })
        }}
        onBankSettingsSave={async (bankSettings) => {
          return await handleAsync({
            success: t("Association.bankSettings.updated"),
            handle: async () => {
              await bankSettingsUpdateMutation.mutateAsync({
                headers,
                params: { id: associationId },
                body: bankSettings,
              })
              await refreshAssociation()
            },
          })
        }}
        onSave={async ({ slug: _slug, ...association }) => {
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
              await queryClient.invalidateQueries({ queryKey: apiClientQuery.user.key() })
              await refreshAssociation()
            },
          })
        }}
      />
    </>
  )
}
