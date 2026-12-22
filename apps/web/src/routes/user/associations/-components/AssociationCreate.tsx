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
import { AssociationFormUI } from "./AssociationFormUI.tsx"
import { ASSOCIATION_EMPTY } from "./associationFormValues.ts"
import { getAssociationConflict } from "./getAssociationConflict.ts"

export interface AssociationCreateProps {
  auth: Pick<AuthState, "authorization">
}

export const AssociationCreate: React.FC<AssociationCreateProps> = (props) => {
  const { auth } = props
  const t = useTranslations()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const associationCreateMutation = useMutation(apiClientQuery.association.create.mutationOptions())

  return (
    <>
      <Header title={t("Association.create.title")} />
      <MainLayout>
        <Section className="pt-3 sm:pt-4">
          <AssociationFormUI
            association={ASSOCIATION_EMPTY}
            isSlugEditable
            conflict={getAssociationConflict({
              error: associationCreateMutation.error,
              association: associationCreateMutation.variables?.body,
            })}
            onSave={async (association) => {
              return await handleAsync({
                success: t("Association.create.success"),
                error: (error) => {
                  return getHasErrorCode(error, "CONFLICT") ? t("Association.conflict") : undefined
                },
                handle: async () => {
                  const { id } = await associationCreateMutation.mutateAsync({
                    headers: { authorization: auth.authorization },
                    body: association,
                  })
                  await Promise.all([
                    queryClient.invalidateQueries({ queryKey: apiClientQuery.association.key() }),
                    queryClient.invalidateQueries({ queryKey: apiClientQuery.user.key() }),
                  ])
                  await navigate({
                    to: "/user/associations/$associationId",
                    params: { associationId: id },
                  })
                },
              })
            }}
          />
        </Section>
      </MainLayout>
    </>
  )
}
