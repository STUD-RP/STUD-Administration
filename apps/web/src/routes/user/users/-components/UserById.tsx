import type { AuthState, UserGetOutput } from "@repo/models/AuthUser"
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { useNavigate, useRouter } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { setAuthUser } from "../../../../auth.functions.ts"
import { apiClientQuery } from "../../../../configuration.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { useInfiniteSearch } from "../../../../Hook/useInfiniteSearch.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import type { UserTab } from "./userTabs.ts"
import { UserByIdUI } from "./UserByIdUI.tsx"

export interface UserByIdProps {
  userId: UserGetOutput["id"]
  currentTab: UserTab
  auth: Pick<AuthState, "authorization" | "user">
}

export const UserById: React.FC<UserByIdProps> = (props) => {
  const { userId, currentTab, auth } = props
  const t = useTranslations()
  const router = useRouter()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const headers = { authorization: auth.authorization }

  const userGetQuery = useSuspenseQuery(
    apiClientQuery.user.get.queryOptions({ input: { headers, params: { id: userId } } }),
  )
  const associationSearch = useInfiniteSearch({
    queryKey: apiClientQuery.user.getFilterValues.queryKey({ input: { headers, query: {} } }),
    queryPage: async ({ searchValue, page, signal }) => {
      return await apiClientQuery.user.getFilterValues.call(
        { headers, query: { query: searchValue, page } },
        { signal },
      )
    },
    isEnabled: auth.user.role === "superAdministrator",
  })
  const userUpdateMutation = useMutation(apiClientQuery.user.update.mutationOptions())

  return (
    <>
      <Header title={userGetQuery.data.displayName} />
      <UserByIdUI
        user={userGetQuery.data}
        associationSearch={associationSearch}
        authenticatedUser={auth.user}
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
                await router.invalidate()
              }
            },
          })
        }}
      />
    </>
  )
}
