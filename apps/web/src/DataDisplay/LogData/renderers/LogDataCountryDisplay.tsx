import type { CountryISO } from "@repo/models/I18n"
import { CountryDisplay } from "../../../i18n/CountryDisplay/CountryDisplay.tsx"
import type { LogDataDisplayProps } from "../registry/_types.ts"

export const LogDataCountryDisplay: React.FC<LogDataDisplayProps<CountryISO>> = (props) => {
  const { value } = props

  return <CountryDisplay countryISO={value} />
}
