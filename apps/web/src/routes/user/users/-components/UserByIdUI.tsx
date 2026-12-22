import { useTranslations } from "use-intl"
import type { LogDataSearchUIProps } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { LogDataSearchUI } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import type { TabsHelperTab } from "../../../../Design/Tabs/Tabs.tsx"
import { TabsHelper } from "../../../../Design/Tabs/Tabs.tsx"
import { MainLayout } from "../../../../Layout/MainLayout/MainLayout.tsx"
import { Section } from "../../../../Layout/Section/Section.tsx"
import type { UserTab } from "./userTabs.ts"
import { USER_TAB_DEFAULT } from "./userTabs.ts"
import type { UserUpdateFormUIProps } from "./UserUpdateFormUI.tsx"
import { UserUpdateFormUI } from "./UserUpdateFormUI.tsx"

export interface UserByIdUIProps extends UserUpdateFormUIProps {
  currentTab: UserTab
  onTabChange: (tab: UserTab) => void
  history: LogDataSearchUIProps
}

export const UserByIdUI: React.FC<UserByIdUIProps> = (props) => {
  const { currentTab, onTabChange, history, ...userUpdateFormProps } = props
  const { authenticatedUser } = userUpdateFormProps
  const t = useTranslations()

  const tabs: Array<TabsHelperTab<UserTab>> = [
    {
      id: "general",
      label: t("User.tabs.general"),
      content: <UserUpdateFormUI {...userUpdateFormProps} />,
    },
  ]
  if (authenticatedUser.role === "superAdministrator") {
    tabs.push({
      id: "history",
      label: t("LogData.label"),
      content: <LogDataSearchUI {...history} />,
    })
  }

  return (
    <MainLayout>
      <Section>
        <TabsHelper
          tabs={tabs}
          defaultTab={USER_TAB_DEFAULT}
          currentTab={currentTab}
          onTabChange={onTabChange}
        />
      </Section>
    </MainLayout>
  )
}
