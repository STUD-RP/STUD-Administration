import type { AuthState } from "@repo/models/AuthUser"
import type { LogDataSearchQuery } from "@repo/models/LogData"
import type { Ticket } from "@repo/models/Ticket"
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useLogDataSearch } from "../../../../DataDisplay/LogData/useLogDataSearch.ts"
import { useAsyncHandler } from "../../../../Hook/useAsyncHandler.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { TicketByIdUI } from "./TicketByIdUI.tsx"
import type { TicketTab } from "./ticketTabs.ts"

export interface TicketByIdProps {
  ticketId: Ticket["id"]
  currentTab: TicketTab
  historySearch: LogDataSearchQuery
  auth: Pick<AuthState, "authorization" | "user">
}

export const TicketById: React.FC<TicketByIdProps> = (props) => {
  const { ticketId, currentTab, historySearch, auth } = props
  const t = useTranslations()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { handleAsync } = useAsyncHandler()

  const headers = { authorization: auth.authorization }

  const ticketGetQuery = useSuspenseQuery(
    apiClientQuery.ticket.get.queryOptions({ input: { headers, params: { id: ticketId } } }),
  )
  const history = useLogDataSearch({
    scope: { entityTable: "Ticket", entityId: ticketId },
    search: historySearch,
    auth,
    isEnabled: currentTab === "history",
  })
  const addMessageMutation = useMutation(apiClientQuery.ticket.addMessage.mutationOptions())
  const updateStatusMutation = useMutation(apiClientQuery.ticket.updateStatus.mutationOptions())

  const refreshTicket = async (): Promise<void> => {
    await queryClient.invalidateQueries({ queryKey: apiClientQuery.ticket.key() })
  }

  return (
    <>
      <Header title={ticketGetQuery.data.subject} />
      <TicketByIdUI
        key={ticketId}
        ticket={ticketGetQuery.data}
        authenticatedUser={auth.user}
        onAnswer={async (message) => {
          return await handleAsync({
            success: t("Ticket.addMessage.success"),
            handle: async () => {
              await addMessageMutation.mutateAsync({
                headers,
                params: { id: ticketId },
                body: message,
              })
              await refreshTicket()
            },
          })
        }}
        isStatusUpdating={updateStatusMutation.isPending}
        onStatusChange={async (status) => {
          await handleAsync({
            success: t("Ticket.updateStatus.success"),
            handle: async () => {
              await updateStatusMutation.mutateAsync({
                headers,
                params: { id: ticketId },
                body: { status },
              })
              await refreshTicket()
            },
          })
        }}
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
      />
    </>
  )
}
