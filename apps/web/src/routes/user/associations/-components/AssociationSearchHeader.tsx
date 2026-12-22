import type { AssociationSearchFilters, AssociationSearchQuery } from "@repo/models/Association"
import type { CountryISO } from "@repo/models/I18n"
import { COUNTRIES_ISO } from "@repo/models/I18n"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import type { SearchFilter } from "../../../../DataDisplay/Search/SearchFilters.tsx"
import {
  getBooleanFilterValues,
  parseBooleanFilterValues,
} from "../../../../DataDisplay/Search/SearchFilters.tsx"
import { SearchHeader } from "../../../../DataDisplay/Search/SearchHeader.tsx"
import { useSortedByLabel } from "../../../../Hook/useSortedByLabel.ts"
import { CountryDisplay } from "../../../../i18n/CountryDisplay/CountryDisplay.tsx"

const FILTERS_CLEARED: AssociationSearchFilters = { addressCountryISO: null, hasBankAccount: null }

export interface AssociationSearchHeaderProps {
  query: AssociationSearchQuery["query"]
  onQueryChange: (query: string | null) => void

  filters: AssociationSearchFilters
  onFiltersChange: (filters: AssociationSearchFilters) => void
}

export const AssociationSearchHeader: React.FC<AssociationSearchHeaderProps> = (props) => {
  const { query, onQueryChange, filters, onFiltersChange } = props
  const t = useTranslations()

  const countriesSorted = useSortedByLabel({
    values: COUNTRIES_ISO,
    getLabel: (countryISO) => {
      return t(`countries.${countryISO}`)
    },
  })

  const searchFilters = useMemo((): SearchFilter[] => {
    return [
      {
        id: "addressCountryISO",
        label: t("Association.address.countryISO"),
        data: countriesSorted.map((countryISO) => {
          return {
            value: countryISO,
            label: t(`countries.${countryISO}`),
            display: <CountryDisplay countryISO={countryISO} />,
          }
        }),
        selectedValues: filters.addressCountryISO ?? [],
        onSelect: (addressCountryISO) => {
          onFiltersChange({ ...filters, addressCountryISO: addressCountryISO as CountryISO[] })
        },
      },
      {
        id: "hasBankAccount",
        label: t("Association.bankAccount.label"),
        isBoolean: true,
        data: [
          { value: String(true), label: t("Association.bankAccount.isSet") },
          { value: String(false), label: t("Association.bankAccount.isNotSet") },
        ],
        selectedValues: getBooleanFilterValues(filters.hasBankAccount),
        onSelect: (hasBankAccount) => {
          onFiltersChange({ ...filters, hasBankAccount: parseBooleanFilterValues(hasBankAccount) })
        },
      },
    ]
  }, [filters, onFiltersChange, t, countriesSorted])

  return (
    <SearchHeader
      query={query}
      onQueryChange={onQueryChange}
      queryPlaceholder={t("Association.searchPlaceholder")}
      filters={searchFilters}
      onFiltersReset={() => {
        onFiltersChange(FILTERS_CLEARED)
      }}
    />
  )
}
