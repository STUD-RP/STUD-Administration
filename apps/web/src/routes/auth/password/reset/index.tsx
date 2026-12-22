import { getHasErrorCode } from "@repo/api-client"
import { EntityZod, getDefaultCatchZod } from "@repo/models/Entity"
import { NAME } from "@repo/utils/configuration"
import { useMutation } from "@tanstack/react-query"
import { createFileRoute, redirect, stripSearchParams, useNavigate } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import * as z from "zod"
import { apiClientQuery, seo } from "../../../../configuration.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { createI18nTranslator } from "../../../../i18n/i18n.ts"
import { AuthPasswordResetUI } from "../../-components/AuthPasswordResetUI.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { token } = Route.useRouteContext()
  const t = useTranslations()
  const navigate = useNavigate()

  const passwordResetMutation = useMutation(
    apiClientQuery.auth.password.reset.mutationOptions({
      onError: async (error) => {
        if (getHasErrorCode(error, "BAD_REQUEST")) {
          await navigate({ to: "/auth/password/forgot" })
        }
      },
    }),
  )
  const { handleAsync } = useAsyncHandler()

  return (
    <AuthPasswordResetUI
      token={token}
      onSubmit={async (values) => {
        await handleAsync({
          success: t("User.passwordReset.success"),
          error: (error) => {
            if (getHasErrorCode(error, "BAD_REQUEST")) {
              return t("User.passwordReset.errorInvalidToken")
            }
            return undefined
          },
          handle: async () => {
            const { email } = await passwordResetMutation.mutateAsync({ body: values })
            await navigate({ to: "/auth/sign-in", search: { callback: null, email } })
          },
        })
      }}
    />
  )
}

const SearchParamsZodObject = z.object({
  token: getDefaultCatchZod(EntityZod.id.nullish(), null),
})

export const Route = createFileRoute("/auth/password/reset/")({
  component: RouteComponent,
  validateSearch: SearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(SearchParamsZodObject.parse({}))],
  },
  beforeLoad: ({ search }) => {
    if (search.token == null) {
      throw redirect({ to: "/auth/password/forgot" })
    }
    return { token: search.token }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("User.passwordReset.title")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
