import type { AuthState } from "@repo/models/AuthUser"
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { useInfiniteSearch } from "../../../../Hook/useInfiniteSearch.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { MainLayout } from "../../../../Layout/MainLayout/MainLayout.tsx"
import { Section } from "../../../../Layout/Section/Section.tsx"
import { TicketCreateFormUI } from "./TicketCreateFormUI.tsx"

export interface TicketCreateProps {
  auth: Pick<AuthState, "authorization">
}

export const TicketCreate: React.FC<TicketCreateProps> = (props) => {
  const { auth } = props
  const t = useTranslations()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const headers = { authorization: auth.authorization }

  const { data: associations } = useSuspenseQuery(
    apiClientQuery.ticket.getFilterValues.queryOptions({ input: { headers, query: {} } }),
  )
  const associationOnly = associations.totalItems === 1 ? (associations.items[0] ?? null) : null

  const associationSearch = useInfiniteSearch({
    queryKey: apiClientQuery.ticket.getFilterValues.queryKey({ input: { headers, query: {} } }),
    queryPage: async ({ searchValue, page, signal }) => {
      return await apiClientQuery.ticket.getFilterValues.call(
        { headers, query: { query: searchValue, page } },
        { signal },
      )
    },
    isEnabled: associationOnly == null,
  })
  const ticketCreateMutation = useMutation(apiClientQuery.ticket.create.mutationOptions())

  return (
    <>
      <Header title={t("Ticket.create.title")} />
      <MainLayout className="pt-3">
        <Section>
          <TicketCreateFormUI
            associationOnly={associationOnly}
            associationSearch={associationSearch}
            onCreate={async (ticketCreate) => {
              await handleAsync({
                success: t("Ticket.create.success"),
                handle: async () => {
                  const { id } = await ticketCreateMutation.mutateAsync({
                    headers,
                    body: ticketCreate,
                  })
                  await queryClient.invalidateQueries({
                    queryKey: apiClientQuery.ticket.search.key(),
                  })
                  await navigate({ to: "/user/tickets/$ticketId", params: { ticketId: id } })
                },
              })
            }}
          />
        </Section>
      </MainLayout>
    </>
  )
}
