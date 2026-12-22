import { LogOut } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../../Design/Button/Button.tsx"
import { AuthLayout } from "./AuthLayout.tsx"

export interface AuthRefusedUIProps {
  accountSwitchURL: string
}
export const AuthRefusedUI: React.FC<AuthRefusedUIProps> = (props) => {
  const { accountSwitchURL } = props
  const t = useTranslations()

  return (
    <AuthLayout title={t("User.refused.title")} subtitle={t("User.refused.description")}>
      <div className="flex flex-col items-center gap-4">
        <p className="text-center text-sm text-content-secondary">{t("User.refused.help")}</p>
        <Button asChild>
          <a href={accountSwitchURL}>
            <LogOut size={18} />
            {t("User.refused.switchAccount")}
          </a>
        </Button>
      </div>
    </AuthLayout>
  )
}
