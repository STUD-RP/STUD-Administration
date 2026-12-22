import type { CountryISO } from "@repo/models/I18n"
import { useTranslations } from "use-intl"

export interface CountryDisplayProps {
  countryISO: CountryISO
}
export const CountryDisplay: React.FC<CountryDisplayProps> = (props) => {
  const { countryISO } = props
  const t = useTranslations()

  const countryName = t(`countries.${countryISO}`)

  return (
    <span className="flex min-w-0 items-center gap-2">
      <img
        src={`/images/countries/${countryISO}.svg`}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-4 w-6 shrink-0 object-contain"
      />
      <span className="truncate" title={countryName}>
        {countryName}
      </span>
    </span>
  )
}
