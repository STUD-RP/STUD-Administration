import { useTranslations } from "use-intl"
import type { LogDataSearchUIProps } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { LogDataSearchUI } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import type { TabsHelperTab } from "../../../../Design/Tabs/Tabs.tsx"
import { TabsHelper } from "../../../../Design/Tabs/Tabs.tsx"
import { MainLayout } from "../../../../Layout/MainLayout/MainLayout.tsx"
import { Section } from "../../../../Layout/Section/Section.tsx"
import type { AssociationTab } from "./associationTabs.ts"
import { ASSOCIATION_TAB_DEFAULT } from "./associationTabs.ts"
import type { AssociationFormUIProps } from "./AssociationFormUI.tsx"
import { AssociationFormUI } from "./AssociationFormUI.tsx"

export interface AssociationByIdUIProps extends AssociationFormUIProps {
  currentTab: AssociationTab
  onTabChange: (tab: AssociationTab) => void
  history: LogDataSearchUIProps
}

export const AssociationByIdUI: React.FC<AssociationByIdUIProps> = (props) => {
  const { currentTab, onTabChange, history, ...associationFormProps } = props
  const t = useTranslations()

  const tabs: Array<TabsHelperTab<AssociationTab>> = [
    {
      id: "general",
      label: t("Association.tabs.general"),
      content: <AssociationFormUI {...associationFormProps} />,
    },
    {
      id: "history",
      label: t("LogData.label"),
      content: <LogDataSearchUI {...history} />,
    },
  ]

  return (
    <MainLayout>
      <Section>
        <TabsHelper
          tabs={tabs}
          defaultTab={ASSOCIATION_TAB_DEFAULT}
          currentTab={currentTab}
          onTabChange={onTabChange}
        />
      </Section>
    </MainLayout>
  )
}
