import type { CountryISO } from "@repo/models/I18n"
import { COUNTRIES_ISO } from "@repo/models/I18n"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { useSortedByLabel } from "../../../../Hook/useSortedByLabel.ts"
import { CountryDisplay } from "../../../../i18n/CountryDisplay/CountryDisplay.tsx"

export interface CountryItem {
  value: CountryISO
  label: string
  display: React.ReactNode
}

export const useCountryItems = (): CountryItem[] => {
  const t = useTranslations()

  const countriesSorted = useSortedByLabel({
    values: COUNTRIES_ISO,
    getLabel: (countryISO) => {
      return t(`countries.${countryISO}`)
    },
  })

  return useMemo(() => {
    return countriesSorted.map((countryISO) => {
      return {
        value: countryISO,
        label: t(`countries.${countryISO}`),
        display: <CountryDisplay countryISO={countryISO} />,
      }
    })
  }, [countriesSorted, t])
}
