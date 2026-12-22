import type { Emails } from "@repo/models/Email"
import { USER_INVITATION_TOKEN_DURATION } from "@repo/models/AuthUser"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT } from "@repo/models/I18n"
import { NAME, WEB_URL } from "@repo/utils/configuration"
import { Section, Text } from "react-email"
import { createTranslator } from "use-intl"
import type * as z from "zod"
import { getIntlConfig } from "../i18n/i18n.ts"
import type { ReactEmail } from "./-components/_utils.ts"
import { EmailCtaButton } from "./-components/EmailCtaButton.tsx"
import { EmailFooter } from "./-components/EmailFooter.tsx"
import { EmailHeading } from "./-components/EmailHeading.tsx"
import { EmailInfoSection } from "./-components/EmailInfoSection.tsx"
import { EmailLinkFallback } from "./-components/EmailLinkFallback.tsx"
import { EmailShell } from "./-components/EmailShell.tsx"

type AuthInvitationProps = z.infer<Emails["AuthInvitation"]>

const Component: ReactEmail<AuthInvitationProps> = async (props) => {
  const {
    i18nLocale,
    timezone,
    webURL,
    userDisplayName,
    passwordResetToken,
    durationAmount,
    durationUnit,
  } = props

  const t = createTranslator(await getIntlConfig(i18nLocale, timezone))

  const passwordURL = new URL("/auth/password/reset", webURL)
  passwordURL.searchParams.set("token", passwordResetToken)

  const durationLabel = t(`Duration.${durationUnit}`, { amount: durationAmount })

  return (
    <EmailShell>
      <EmailHeading>{t("emails.AuthInvitation.title", { platformName: NAME })}</EmailHeading>

      <EmailInfoSection>
        <Text className="m-0 text-[14px] text-[#374151]">
          {t.rich("emails.AuthInvitation.description", {
            platformName: NAME,
            name: () => {
              return (
                <strong className="font-semibold underline underline-offset-2">
                  {userDisplayName}
                </strong>
              )
            },
          })}
        </Text>
      </EmailInfoSection>

      <EmailCtaButton href={passwordURL.toString()}>
        {t("emails.AuthInvitation.button")}
      </EmailCtaButton>

      <Section className="mb-4 px-0 py-2">
        <EmailLinkFallback href={passwordURL.toString()}>
          {t("emails.shared.buttonFallback")}
        </EmailLinkFallback>
        <Text className="m-0 mt-3 text-[13px] text-[#6b7280]">
          {t("emails.AuthInvitation.expiration", { duration: durationLabel })}
        </Text>
        <Text className="m-0 mt-3 text-[13px] text-[#6b7280]">
          {t("emails.AuthInvitation.footer")}
        </Text>
      </Section>

      <EmailFooter webURL={webURL} />
    </EmailShell>
  )
}

Component.PreviewProps = {
  i18nLocale: I18N_LOCALE_DEFAULT,
  timezone: TIMEZONE_DEFAULT,
  webURL: WEB_URL,
  userDisplayName: "Camille MARTIN",
  passwordResetToken: "01a1c53d-1a27-710e-bdcb-23b63f5abfa3",
  durationAmount: USER_INVITATION_TOKEN_DURATION.amount,
  durationUnit: USER_INVITATION_TOKEN_DURATION.unit,
}

export const AuthInvitation = {
  component: Component,
  getSubject: async (props: AuthInvitationProps) => {
    const t = createTranslator(await getIntlConfig(props.i18nLocale, props.timezone))
    return t("emails.AuthInvitation.subject", { platformName: NAME })
  },
}

export default Component
