import { getHasErrorCode } from "@repo/api-client"
import type { AuthState } from "@repo/models/AuthUser"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { MainLayout } from "../../../../Layout/MainLayout/MainLayout.tsx"
import { Section } from "../../../../Layout/Section/Section.tsx"
import { UserCreateFormUI } from "./UserCreateFormUI.tsx"
import { useUserAssociationSearch } from "./useUserAssociationSearch.ts"

export interface UserCreateProps {
  auth: Pick<AuthState, "authorization" | "user">
}

export const UserCreate: React.FC<UserCreateProps> = (props) => {
  const { auth } = props
  const t = useTranslations()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const associationSearch = useUserAssociationSearch({ auth })
  const userCreateMutation = useMutation(apiClientQuery.user.create.mutationOptions())

  const emailAlreadyUsed = getHasErrorCode(userCreateMutation.error, "CONFLICT")
    ? (userCreateMutation.variables?.body.email ?? null)
    : null

  return (
    <>
      <Header title={t("User.create.title")} />
      <MainLayout className="pt-3">
        <Section>
          <UserCreateFormUI
            associationSearch={associationSearch}
            emailAlreadyUsed={emailAlreadyUsed}
            onCreate={async (userCreate) => {
              await handleAsync({
                success: t("User.create.success", { email: userCreate.email }),
                error: (error) => {
                  if (getHasErrorCode(error, "CONFLICT")) {
                    return t("User.create.error")
                  }
                  return undefined
                },
                handle: async () => {
                  const { id } = await userCreateMutation.mutateAsync({
                    headers: { authorization: auth.authorization },
                    body: userCreate,
                  })
                  await queryClient.invalidateQueries({
                    queryKey: apiClientQuery.user.search.key(),
                  })
                  await navigate({ to: "/user/users/$userId", params: { userId: id } })
                },
              })
            }}
          />
        </Section>
      </MainLayout>
    </>
  )
}
