import type { Association, AssociationBankSettings } from "@repo/models/Association"
import type { UserInfo } from "@repo/models/AuthUser"
import { useTranslations } from "use-intl"
import type { LogDataSearchUIProps } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { LogDataSearchUI } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { DataError } from "../../../../Design/DataError/DataError.tsx"
import { Spinner } from "../../../../Design/Spinner/Spinner.tsx"
import type { TabsHelperTab } from "../../../../Design/Tabs/Tabs.tsx"
import { TabsHelper } from "../../../../Design/Tabs/Tabs.tsx"
import { MainLayout } from "../../../../Layout/MainLayout/MainLayout.tsx"
import { Section } from "../../../../Layout/Section/Section.tsx"
import type { AssociationBankSettingsFormUIProps } from "./AssociationBankSettingsFormUI.tsx"
import { AssociationBankSettingsFormUI } from "./AssociationBankSettingsFormUI.tsx"
import type { AssociationFormUIProps } from "./AssociationFormUI.tsx"
import { AssociationFormUI } from "./AssociationFormUI.tsx"
import type { AssociationSubscriptionFormUIProps } from "./AssociationSubscriptionFormUI.tsx"
import { AssociationSubscriptionFormUI } from "./AssociationSubscriptionFormUI.tsx"
import type { AssociationSummaryUIProps } from "./AssociationSummaryUI.tsx"
import { AssociationSummaryUI } from "./AssociationSummaryUI.tsx"
import type { AssociationTab } from "./associationTabs.ts"
import { ASSOCIATION_TAB_DEFAULT } from "./associationTabs.ts"

export interface AssociationByIdUIProps {
  association: Association
  conflict: AssociationFormUIProps["conflict"]
  onSave: AssociationFormUIProps["onSave"]
  onSubscriptionSave: AssociationSubscriptionFormUIProps["onSave"]

  /** `undefined` until they are loaded. */
  bankSettings: AssociationBankSettings | undefined
  isBankSettingsError: boolean
  onBankSettingsSave: AssociationBankSettingsFormUIProps["onSave"]

  summary: AssociationSummaryUIProps
  history: LogDataSearchUIProps
  authenticatedUser: Pick<UserInfo, "role">

  currentTab: AssociationTab
  onTabChange: (tab: AssociationTab) => void
}

export const AssociationByIdUI: React.FC<AssociationByIdUIProps> = (props) => {
  const {
    association,
    conflict,
    onSave,
    onSubscriptionSave,
    bankSettings,
    isBankSettingsError,
    onBankSettingsSave,
    summary,
    history,
    authenticatedUser,
    currentTab,
    onTabChange,
  } = props
  const t = useTranslations()

  const isSuperAdministrator = authenticatedUser.role === "superAdministrator"

  const getBankSettingsContent = (): React.ReactNode => {
    if (isBankSettingsError) {
      return <DataError />
    }
    if (bankSettings == null) {
      return (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      )
    }
    return <AssociationBankSettingsFormUI bankSettings={bankSettings} onSave={onBankSettingsSave} />
  }

  const tabs: Array<TabsHelperTab<AssociationTab>> = [
    {
      id: "general",
      label: t("Association.tabs.general"),
      content: (
        <AssociationFormUI
          association={association}
          isSlugEditable={false}
          conflict={conflict}
          onSave={onSave}
        />
      ),
    },
    {
      id: "summary",
      label: t("Association.tabs.summary"),
      content: <AssociationSummaryUI {...summary} />,
    },
    {
      id: "subscription",
      label: t("Association.tabs.subscription"),
      content: (
        <AssociationSubscriptionFormUI
          subscription={association}
          isReadOnly={!isSuperAdministrator}
          onSave={onSubscriptionSave}
        />
      ),
    },
  ]
  if (isSuperAdministrator) {
    tabs.push({
      id: "bankSettings",
      label: t("Association.tabs.bankSettings"),
      content: getBankSettingsContent(),
    })
  }
  tabs.push({
    id: "history",
    label: t("LogData.label"),
    content: <LogDataSearchUI {...history} />,
  })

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
