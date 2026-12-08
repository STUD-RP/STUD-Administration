import type { UserSearchItem } from "@repo/models/AuthUser"
import { useTranslations } from "use-intl"
import { OperatingSystemDisplay } from "../../../../Design/OperatingSystemDisplay/OperatingSystemDisplay.tsx"
import { WebBrowserDisplay } from "../../../../Design/WebBrowserDisplay/WebBrowserDisplay.tsx"

const DEVICE_ICON_SIZE = 18

export interface UserLastConnectionProps {
  lastConnection: UserSearchItem["lastConnection"]
}
export const UserLastConnection: React.FC<UserLastConnectionProps> = (props) => {
  const { lastConnection } = props
  const t = useTranslations()

  if (lastConnection == null) {
    return <></>
  }
  const { lastUsed, operatingSystemName, browserName } = lastConnection

  return (
    <span>
      {t.rich("User.lastConnection.value", {
        date: lastUsed,
        hasOperatingSystem: String(operatingSystemName != null),
        hasBrowser: String(browserName != null),
        operatingSystem: () => {
          return (
            <OperatingSystemDisplay
              os={operatingSystemName ?? undefined}
              size={DEVICE_ICON_SIZE}
              withLabel={false}
            />
          )
        },
        browser: () => {
          return (
            <WebBrowserDisplay
              browser={browserName ?? undefined}
              size={DEVICE_ICON_SIZE}
              withLabel={false}
            />
          )
        },
      })}
    </span>
  )
}
