import type {
  AssociationSearchFilters,
  AssociationSearchQuery,
  AssociationStatus,
} from "@repo/models/Association"
import { ASSOCIATION_STATUSES } from "@repo/models/Association"
import type { UserInfo } from "@repo/models/AuthUser"
import type { CountryISO } from "@repo/models/I18n"
import { Link } from "@tanstack/react-router"
import { Plus } from "lucide-react"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { AssociationStatusBadge } from "../../../../DataDisplay/Association/AssociationStatusBadge/AssociationStatusBadge.tsx"
import type { SearchFilter } from "../../../../DataDisplay/Search/SearchFilters.tsx"
import {
  getBooleanFilterValues,
  parseBooleanFilterValues,
} from "../../../../DataDisplay/Search/SearchFilters.tsx"
import { SearchHeader } from "../../../../DataDisplay/Search/SearchHeader.tsx"
import { Button } from "../../../../Design/Button/Button.tsx"
import { useCountryItems } from "./useCountryItems.tsx"

const FILTERS_CLEARED: AssociationSearchFilters = {
  status: null,
  addressCountryISO: null,
  hasBankAccount: null,
}

export interface AssociationSearchHeaderProps {
  query: AssociationSearchQuery["query"]
  onQueryChange: (query: string | null) => void

  filters: AssociationSearchFilters
  onFiltersChange: (filters: AssociationSearchFilters) => void

  authenticatedUser: Pick<UserInfo, "role">
}

export const AssociationSearchHeader: React.FC<AssociationSearchHeaderProps> = (props) => {
  const { query, onQueryChange, filters, onFiltersChange, authenticatedUser } = props
  const t = useTranslations()

  const countryItems = useCountryItems()

  const isSuperAdministrator = authenticatedUser.role === "superAdministrator"

  const searchFilters = useMemo((): SearchFilter[] => {
    const filtersForEveryone: SearchFilter[] = [
      {
        id: "status",
        label: t("Association.status.label"),
        data: ASSOCIATION_STATUSES.map((status) => {
          return {
            value: status,
            label: t(`Association.status.values.${status}`),
            display: <AssociationStatusBadge status={status} />,
          }
        }),
        selectedValues: filters.status ?? [],
        onSelect: (status) => {
          onFiltersChange({ ...filters, status: status as AssociationStatus[] })
        },
      },
      {
        id: "addressCountryISO",
        label: t("Association.address.countryISO"),
        data: countryItems,
        selectedValues: filters.addressCountryISO ?? [],
        onSelect: (addressCountryISO) => {
          onFiltersChange({ ...filters, addressCountryISO: addressCountryISO as CountryISO[] })
        },
      },
    ]
    if (!isSuperAdministrator) {
      return filtersForEveryone
    }
    return [
      ...filtersForEveryone,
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
  }, [filters, onFiltersChange, t, countryItems, isSuperAdministrator])

  return (
    <>
      <SearchHeader
        query={query}
        onQueryChange={onQueryChange}
        queryPlaceholder={t("Association.searchPlaceholder")}
        filters={searchFilters}
        onFiltersReset={() => {
          onFiltersChange(FILTERS_CLEARED)
        }}
      />

      {isSuperAdministrator ? (
        <Button asChild className="h-10 shrink-0 px-2 sm:px-4">
          <Link to="/user/associations/create" aria-label={t("Association.create.action")}>
            <Plus size={18} />
            <span className="hidden sm:inline">{t("Association.create.action")}</span>
          </Link>
        </Button>
      ) : (
        <></>
      )}
    </>
  )
}
