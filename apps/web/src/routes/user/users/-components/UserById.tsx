import type { AuthState, UserGetOutput } from "@repo/models/AuthUser"
import type { LogDataSearchQuery } from "@repo/models/LogData"
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { useNavigate, useRouter } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { setAuthUser } from "../../../../auth.functions.ts"
import { apiClientQuery } from "../../../../configuration.ts"
import { useLogDataSearch } from "../../../../DataDisplay/LogData/useLogDataSearch.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import type { UserTab } from "./userTabs.ts"
import { UserByIdUI } from "./UserByIdUI.tsx"
import { useUserAssociationSearch } from "./useUserAssociationSearch.ts"

export interface UserByIdProps {
  userId: UserGetOutput["id"]
  currentTab: UserTab
  historySearch: LogDataSearchQuery
  auth: Pick<AuthState, "authorization" | "user">
}

export const UserById: React.FC<UserByIdProps> = (props) => {
  const { userId, currentTab, historySearch, auth } = props
  const t = useTranslations()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const headers = { authorization: auth.authorization }

  const userGetQuery = useSuspenseQuery(
    apiClientQuery.user.get.queryOptions({ input: { headers, params: { id: userId } } }),
  )
  const associationSearch = useUserAssociationSearch({ auth })
  const history = useLogDataSearch({
    scope: { entityTable: "User", entityId: userId },
    search: historySearch,
    auth,
    isEnabled: currentTab === "history" && auth.user.role === "superAdministrator",
  })
  const userUpdateMutation = useMutation(apiClientQuery.user.update.mutationOptions())

  return (
    <>
      <Header title={userGetQuery.data.displayName} />
      <UserByIdUI
        user={userGetQuery.data}
        associationSearch={associationSearch}
        authenticatedUser={auth.user}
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
        onUpdate={async (userUpdate) => {
          return await handleAsync({
            success: t("User.update.success"),
            handle: async () => {
              await userUpdateMutation.mutateAsync({
                headers,
                params: { id: userId },
                body: userUpdate,
              })
              await queryClient.invalidateQueries({ queryKey: apiClientQuery.user.key() })
              if (userId === auth.user.id) {
                setAuthUser(queryClient, { displayName: userUpdate.displayName })
              }
              await router.invalidate()
            },
          })
        }}
      />
    </>
  )
}
