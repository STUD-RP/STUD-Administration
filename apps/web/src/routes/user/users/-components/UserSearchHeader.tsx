import type { AssociationSummary } from "@repo/models/Association"
import type { UserRole, UserSearchFilters, UserSearchQuery } from "@repo/models/AuthUser"
import { USER_ROLES } from "@repo/models/AuthUser"
import type { CalendarDayRange } from "@repo/models/Entity"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import type {
  SearchFilter,
  SearchFilterDateRange,
} from "../../../../DataDisplay/Search/SearchFilters.tsx"
import { SearchHeader } from "../../../../DataDisplay/Search/SearchHeader.tsx"
import type { UseSearchableComboboxOutput } from "../../../../Design/Combobox/useSearchableCombobox.ts"
import { useSortedByLabel } from "../../../../Hook/useSortedByLabel.ts"
import { UserRoleBadge } from "../../../../DataDisplay/AuthUser/UserRoleBadge/UserRoleBadge.tsx"

export interface UserSearchHeaderProps {
  query: UserSearchQuery["query"]
  onQueryChange: (query: string | null) => void

  filters: UserSearchFilters
  onFiltersChange: (filters: UserSearchFilters) => void

  createdAtRange: CalendarDayRange
  onCreatedAtRangeChange: (createdAtRange: CalendarDayRange) => void

  associationFilter: UseSearchableComboboxOutput<AssociationSummary>
}

export const UserSearchHeader: React.FC<UserSearchHeaderProps> = (props) => {
  const {
    query,
    onQueryChange,
    filters,
    onFiltersChange,
    createdAtRange,
    onCreatedAtRangeChange,
    associationFilter,
  } = props
  const t = useTranslations()

  const rolesSorted = useSortedByLabel({
    values: USER_ROLES,
    getLabel: (role) => {
      return t(`User.role.values.${role}`)
    },
  })

  const searchFilters = useMemo((): SearchFilter[] => {
    return [
      {
        id: "role",
        label: t("User.role.label"),
        data: rolesSorted.map((role) => {
          return {
            value: role,
            label: t(`User.role.values.${role}`),
            display: <UserRoleBadge role={role} />,
          }
        }),
        selectedValues: filters.role ?? [],
        onSelect: (role) => {
          onFiltersChange({ ...filters, role: role as UserRole[] })
        },
      },
      {
        id: "associationIds",
        label: t("User.associations.label"),
        data: associationFilter.items.map((association) => {
          return { value: association.id, label: association.name }
        }),
        selectedValues: filters.associationIds ?? [],
        onSelect: (associationIds) => {
          onFiltersChange({ ...filters, associationIds })
        },
        search: associationFilter.search,
        onOpenChange: associationFilter.onOpenChange,
      },
    ]
  }, [filters, onFiltersChange, t, rolesSorted, associationFilter])

  const dateRangeFilters = useMemo((): SearchFilterDateRange[] => {
    return [
      {
        id: "createdAt",
        label: t("User.createdAt.label"),
        value: createdAtRange,
        onChange: onCreatedAtRangeChange,
      },
    ]
  }, [createdAtRange, onCreatedAtRangeChange, t])

  return (
    <SearchHeader
      query={query}
      onQueryChange={onQueryChange}
      filters={searchFilters}
      dateRangeFilters={dateRangeFilters}
      onFiltersReset={() => {
        onFiltersChange({ role: null, associationIds: null })
      }}
    />
  )
}
