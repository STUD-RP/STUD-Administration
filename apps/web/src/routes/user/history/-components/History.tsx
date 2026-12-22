import type { AuthState } from "@repo/models/AuthUser"
import type { LogDataSearchQuery } from "@repo/models/LogData"
import { useTranslations } from "use-intl"
import { LogDataSearchHeader } from "../../../../DataDisplay/LogData/LogDataSearchHeader.tsx"
import { LogDataSearchUI } from "../../../../DataDisplay/LogData/LogDataSearchUI.tsx"
import { useLogDataSearch } from "../../../../DataDisplay/LogData/useLogDataSearch.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"

export interface HistoryProps {
  search: LogDataSearchQuery
  auth: Pick<AuthState, "authorization">
}

export const History: React.FC<HistoryProps> = (props) => {
  const { search, auth } = props
  const t = useTranslations()

  const history = useLogDataSearch({ scope: null, search, auth, isEnabled: true })

  return (
    <>
      <Header title={t("LogData.label")} content={<LogDataSearchHeader {...history} />} />
      <LogDataSearchUI {...history} />
    </>
  )
}
