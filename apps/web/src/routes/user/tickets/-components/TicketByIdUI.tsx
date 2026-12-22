import type { UserInfo } from "@repo/models/AuthUser"
import type { TicketGetOutput } from "@repo/models/Ticket"
import { useTranslations } from "use-intl"
import type { LogDataSearchUIProps } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { LogDataSearchUI } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { TabsHelper } from "../../../../Design/Tabs/Tabs.tsx"
import { MainLayout } from "../../../../Layout/MainLayout/MainLayout.tsx"
import { Section } from "../../../../Layout/Section/Section.tsx"
import type { TicketAnswerFormUIProps } from "./TicketAnswerFormUI.tsx"
import { TicketAnswerFormUI } from "./TicketAnswerFormUI.tsx"
import type { TicketSummaryProps } from "./TicketSummary.tsx"
import { TicketSummary } from "./TicketSummary.tsx"
import type { TicketTab } from "./ticketTabs.ts"
import { TICKET_TAB_DEFAULT } from "./ticketTabs.ts"
import { TicketThread } from "./TicketThread.tsx"

export interface TicketByIdUIProps {
  ticket: TicketGetOutput
  authenticatedUser: Pick<UserInfo, "role">
  onAnswer: TicketAnswerFormUIProps["onAnswer"]
  isStatusUpdating: TicketSummaryProps["isStatusUpdating"]
  onStatusChange: TicketSummaryProps["onStatusChange"]

  history: LogDataSearchUIProps

  currentTab: TicketTab
  onTabChange: (tab: TicketTab) => void
}

export const TicketByIdUI: React.FC<TicketByIdUIProps> = (props) => {
  const {
    ticket,
    authenticatedUser,
    onAnswer,
    isStatusUpdating,
    onStatusChange,
    history,
    currentTab,
    onTabChange,
  } = props
  const t = useTranslations()

  return (
    <MainLayout>
      <Section>
        <TabsHelper<TicketTab>
          tabs={[
            {
              id: "general",
              label: t("Ticket.tabs.general"),
              content: (
                <div className="grid gap-5 pb-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
                  <div className="lg:sticky lg:top-0 lg:order-last">
                    <TicketSummary
                      ticket={ticket}
                      isStatusEditable={authenticatedUser.role === "superAdministrator"}
                      isStatusUpdating={isStatusUpdating}
                      onStatusChange={onStatusChange}
                    />
                  </div>
                  <div className="flex flex-col gap-6">
                    <TicketThread messages={ticket.messages} />
                    <TicketAnswerFormUI onAnswer={onAnswer} />
                  </div>
                </div>
              ),
            },
            {
              id: "history",
              label: t("LogData.label"),
              content: <LogDataSearchUI {...history} />,
            },
          ]}
          defaultTab={TICKET_TAB_DEFAULT}
          currentTab={currentTab}
          onTabChange={onTabChange}
        />
      </Section>
    </MainLayout>
  )
}
