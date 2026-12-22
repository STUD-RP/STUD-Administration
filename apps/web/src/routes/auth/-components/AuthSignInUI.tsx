import { NAME } from "@repo/utils/configuration"
import { LogIn } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../../Design/Button/Button.tsx"
import { AuthLayout } from "./AuthLayout.tsx"

export interface AuthSignInUIProps {
  signInURL: string
  hasFailed: boolean
}
export const AuthSignInUI: React.FC<AuthSignInUIProps> = (props) => {
  const { signInURL, hasFailed } = props
  const t = useTranslations()

  return (
    <AuthLayout title={t("actions.signIn")} subtitle={t("User.signIn.subtitle", { name: NAME })}>
      <div className="flex flex-col items-center gap-4">
        {hasFailed ? (
          <p role="alert" className="text-center text-sm text-state-error">
            {t("User.signIn.error")}
          </p>
        ) : (
          <></>
        )}
        <Button asChild>
          <a href={signInURL}>
            <LogIn size={18} />
            {t("actions.signIn")}
          </a>
        </Button>
      </div>
    </AuthLayout>
  )
}
